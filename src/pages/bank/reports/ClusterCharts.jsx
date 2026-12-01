/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: API가 제공하는 군집 비중과 사분위 통계로 규모 및 특성 비교 차트를 그립니다.
 */
import { useState } from "react";
import { Panel, Select, dimensionLabel, number, percent } from "./ReportUI.jsx";

const colors = ["#1c65c5", "#087f70", "#8053b7", "#986314", "#b24865", "#4e7192"];
export const clusterColor = (index) => colors[index % colors.length];
const shareLabel = (value) => (Number.isFinite(value) ? percent(value * 100) : "—");
const measure = (value, unit) => number(value, unit === "KRW" ? "원" : unit);
const compact = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });
const axisValue = (value, unit) => compact.format(value) + (unit === "KRW" ? "원" : (unit ?? ""));

function ShareStrip({ segments, label }) {
  return (
    <div className="analytics-share-strip" role="group" aria-label={label}>
      {segments
        .filter(({ share }) => Number.isFinite(share) && share > 0)
        .map(({ id, index, share, caption }) => {
          const description = `군집 ${id} · ${shareLabel(share)} · ${caption}`;
          return (
            <span
              key={id}
              tabIndex={0}
              role="img"
              aria-label={description}
              title={description}
              style={{
                inlineSize: `${share * 100}%`,
                background: clusterColor(index),
              }}
            >
              {share >= 0.13 && <b>{shareLabel(share)}</b>}
            </span>
          );
        })}
    </div>
  );
}

export function ClusterProfiles({ clusters, unit, selected, onSelect }) {
  return (
    <div className="analytics-profiles" aria-label="군집 프로필 선택">
      {clusters.map((row, index) => (
        <button
          type="button"
          key={row.cluster_id}
          className="analytics-profile"
          aria-pressed={String(row.cluster_id) === selected}
          aria-controls="analytics-selected-cluster"
          onClick={() => onSelect(String(row.cluster_id))}
          style={{ "--cluster-color": clusterColor(index) }}
        >
          <span className="analytics-profile-tag">
            <i />
            군집 {row.cluster_id}
          </span>
          <strong>{row.name}</strong>
          <span className="analytics-profile-metric">
            <b>{number(row.count, unit)}</b>
            <span>{shareLabel(row.share)}</span>
          </span>
          <span className="analytics-profile-note">{row.description?.[0] || row.insight}</span>
        </button>
      ))}
    </div>
  );
}

export function ClusterShare({ clusters, unit }) {
  return (
    <Panel title="표본 규모 비교" note="전체 분석 표본 중 비중">
      <ShareStrip
        label="전체 군집 비중"
        segments={clusters.map((row, index) => ({
          id: row.cluster_id,
          index,
          share: row.share,
          caption: number(row.count, unit),
        }))}
      />
      <div className="analytics-micro-metrics">
        {clusters.map((row, index) => (
          <div key={row.cluster_id}>
            <span>
              <i className="analytics-cluster-dot" style={{ background: clusterColor(index) }} />{" "}
              군집 {row.cluster_id}
            </span>
            <b>
              {number(row.count, unit)} · {shareLabel(row.share)}
            </b>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function ClusterFeature({ clusters, defaultMetric, metricName }) {
  const keys = [...new Set(clusters.flatMap((row) => Object.keys(row.numeric)))];
  const [metric, setMetric] = useState(
    keys.includes(defaultMetric) ? defaultMetric : (keys[0] ?? ""),
  );
  const rows = clusters.map((row, index) => ({
    id: row.cluster_id,
    color: clusterColor(index),
    ...row.numeric[metric],
  }));
  const values = rows
    .flatMap((row) => [row.p25, row.p75, row.median, row.mean])
    .filter(Number.isFinite);
  const rawMin = values.length ? Math.min(...values) : 0;
  const rawMax = values.length ? Math.max(...values) : 0;
  const padding = (rawMax - rawMin || Math.max(1, Math.abs(rawMax) * 0.1)) * 0.1;
  const min = rawMin >= 0 ? Math.max(0, rawMin - padding) : rawMin - padding;
  const max = rawMax + padding;
  const position = (n) => `${((n - min) / (max - min)) * 100}%`;
  const unit = rows.find((row) => row.unit)?.unit;
  return (
    <Panel
      title="수치 특성 분포"
      note="군집별 평균과 가운데 50% 범위 · 오른쪽은 중앙값"
      action={
        <Select
          label="비교 지표"
          value={metric}
          options={keys.map((key) => [key, metricName(key)])}
          onChange={setMetric}
        />
      }
    >
      {values.length ? (
        <>
          <div className="analytics-feature-legend" aria-label="차트 범례">
            <span>
              <i className="analytics-swatch-range" />
              25–75백분위
            </span>
            <span>
              <i className="analytics-swatch-median" />
              중앙값
            </span>
            <span>
              <i className="analytics-swatch-mean" />
              평균
            </span>
          </div>
          <figure className="analytics-range-chart" aria-label={metricName(metric) + " 군집 비교"}>
            {rows.map((row) => {
              const info = `군집 ${row.id} · 25백분위 ${measure(row.p25, row.unit)} · 75백분위 ${measure(row.p75, row.unit)} · 중앙값 ${measure(row.median, row.unit)} · 평균 ${measure(row.mean, row.unit)}`;
              return (
                <div className="analytics-range-row" key={row.id}>
                  <b>군집 {row.id}</b>
                  {Number.isFinite(row.median) ? (
                    <>
                      <div
                        className="analytics-range-track"
                        style={{ "--cluster-color": row.color }}
                        tabIndex={0}
                        role="img"
                        aria-label={info}
                        title={info}
                      >
                        {Number.isFinite(row.p25) && Number.isFinite(row.p75) && (
                          <i
                            className="analytics-range-band"
                            style={{
                              left: position(row.p25),
                              width: `${((row.p75 - row.p25) / (max - min)) * 100}%`,
                            }}
                          />
                        )}
                        <i
                          className="analytics-range-median"
                          style={{ left: position(row.median) }}
                        />
                        {Number.isFinite(row.mean) && (
                          <i
                            className="analytics-range-mean"
                            style={{ left: position(row.mean) }}
                          />
                        )}
                      </div>
                      <span>{measure(row.median, row.unit)}</span>
                    </>
                  ) : (
                    <span className="analytics-muted">산출값 없음</span>
                  )}
                </div>
              );
            })}
            <div className="analytics-range-axis">
              <span />
              <div>
                <span>{axisValue(min, unit)}</span>
                <span>{axisValue(max, unit)}</span>
              </div>
              <span />
            </div>
          </figure>
        </>
      ) : (
        <p className="analytics-muted">선택한 지표의 수치 분포가 없습니다.</p>
      )}
    </Panel>
  );
}

export function IndustryShares({ rows, clusters }) {
  const byIndustry = new Map();
  for (const row of rows) {
    if (!byIndustry.has(row.industry)) byIndustry.set(row.industry, new Map());
    byIndustry.get(row.industry).set(row.cluster_id, row);
  }
  if (!byIndustry.size) return <p className="analytics-muted">표시할 업종별 분포가 없습니다.</p>;
  return (
    <div className="analytics-industry-chart">
      <div className="analytics-feature-legend">
        {clusters.map((cluster, index) => (
          <span key={cluster.cluster_id}>
            <i className="analytics-cluster-dot" style={{ background: clusterColor(index) }} />
            군집 {cluster.cluster_id}
          </span>
        ))}
      </div>
      {[...byIndustry].map(([industry, groups]) => {
        const name = dimensionLabel("industry", industry);
        return (
          <div className="analytics-industry-row" key={industry}>
            <b>{name}</b>
            <ShareStrip
              label={name + " 군집 비중"}
              segments={clusters.map((cluster, index) => {
                const row = groups.get(cluster.cluster_id);
                return {
                  id: cluster.cluster_id,
                  index,
                  share: row?.share_within_industry,
                  caption: number(row?.count, "건"),
                };
              })}
            />
            <span>
              {number(
                [...groups.values()].reduce((sum, row) => sum + row.count, 0),
                "건",
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
