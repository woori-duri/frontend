/**
 * 담당자: 최윤하
 * 날짜: 2026-11-26
 * 기능: 종합·예측·이상징후·고객·융합 분석의 시연용 화면을 구성합니다.
 */
import { useState } from "react";
import {
  BarList,
  DonutChart,
  SegmentPlot,
  TrendChart,
  formatAmount,
  formatCount,
  formatWon,
} from "./ReportCharts.jsx";

function Card({ title, caption, children, className = "", action }) {
  return (
    <section className={`report-card ${className}`}>
      <div className="report-card-head">
        <div>
          <h2>{title}</h2>
          {caption && <small>{caption}</small>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Kpis({ items }) {
  return (
    <div className="report-kpis">
      {items.map((item) => (
        <div className="report-kpi" key={item.label}>
          <div className="report-kpi-top">
            <span className="report-kpi-icon">{item.icon}</span>
            <span>{item.label}</span>
          </div>
          <strong>{item.value}</strong>
          <small>{item.note}</small>
        </div>
      ))}
    </div>
  );
}

function DataTable({ columns, rows, onRowClick, emptyText = "해당 조건의 항목이 없습니다." }) {
  if (!rows.length) return <div className="report-inline-empty">{emptyText}</div>;
  return (
    <div className="report-table-scroll">
      <table className="report-table">
        <thead>
          <tr>
            {columns.map(([key, label]) => (
              <th key={key}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.id ?? row.name ?? index}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? "clickable" : ""}
            >
              {columns.map(([key, , render]) => (
                <td key={key}>{render ? render(row[key], row) : row[key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const detail = (title, body, metrics) => ({ title, body, metrics });

export function Overview({ snapshot, onDetail }) {
  const top = snapshot.byIndustry[0];
  return (
    <div className="report-section">
      <Kpis
        items={[
          {
            icon: "▤",
            label: "총 결제액",
            value: formatAmount(snapshot.amount),
            note: `전기 대비 ▲ ${snapshot.growth.toFixed(1)}%`,
          },
          {
            icon: "▦",
            label: "총 거래 건수",
            value: `${formatCount(snapshot.count)}건`,
            note: "선택 조건의 시연 집계",
          },
          {
            icon: "▣",
            label: "평균 결제액",
            value: formatWon(snapshot.average),
            note: "결제액 ÷ 거래 건수",
          },
          {
            icon: "↶",
            label: "취소·환불률",
            value: `${snapshot.refundRate.toFixed(1)}%`,
            note: `${formatCount(snapshot.refundCount)}건 · 시연 추정`,
          },
        ]}
      />
      <div className="report-grid-main">
        <Card title="결제액 및 거래 추이" caption="선택 기간을 12개 구간으로 나눈 시연 집계">
          <TrendChart items={snapshot.trend} />
        </Card>
        <Card title="업종별 결제 비중">
          <DonutChart items={snapshot.byIndustry} total={snapshot.amount} />
        </Card>
      </div>
      <div className="report-grid-main equal">
        <Card title="업종별 성장률" caption="이전 기간 대비 · 시연 예시">
          <BarList items={snapshot.byIndustry.slice().sort((a, b) => b.growth - a.growth)} />
        </Card>
        <Card title="주요 분석 인사이트" caption="시연용 집계에서 자동 구성한 문구">
          <div className="report-insights">
            <button
              onClick={() =>
                onDetail(
                  detail(
                    `${top.name} 결제 비중`,
                    "선택 조건에서 결제액이 가장 큰 업종입니다. 실제 의사결정에는 검증된 거래 데이터가 필요합니다.",
                    [
                      ["결제액", formatAmount(top.amount)],
                      ["비중", `${top.share.toFixed(1)}%`],
                    ],
                  ),
                )
              }
            >
              <span className="positive">↗</span>
              <b>{top.name} 업종 결제 비중 1위</b>
              <small>전체 결제액의 {top.share.toFixed(1)}%</small>
              <span>›</span>
            </button>
            <button
              onClick={() =>
                onDetail(
                  detail(
                    "취소·환불 현황",
                    "취소 및 환불 건수와 비율은 시연용 업종 비율을 이용해 계산했습니다.",
                    [
                      ["취소·환불 건수", `${formatCount(snapshot.refundCount)}건`],
                      ["취소·환불률", `${snapshot.refundRate.toFixed(1)}%`],
                    ],
                  ),
                )
              }
            >
              <span className="warning">△</span>
              <b>취소·환불 흐름 확인</b>
              <small>
                {formatCount(snapshot.refundCount)}건 · {snapshot.refundRate.toFixed(1)}%
              </small>
              <span>›</span>
            </button>
            <button
              onClick={() =>
                onDetail(
                  detail(
                    "정산 처리 현황",
                    "결제액에서 시연용 정산 처리 비율을 적용한 화면 예시입니다.",
                    [
                      ["정산 처리액", formatAmount(snapshot.settlementAmount)],
                      ["대기액", formatAmount(snapshot.settlementPending)],
                    ],
                  ),
                )
              }
            >
              <span className="info">▣</span>
              <b>정산 처리 현황</b>
              <small>처리액 {formatAmount(snapshot.settlementAmount)}</small>
              <span>›</span>
            </button>
          </div>
        </Card>
      </div>
      <div className="report-grid-main equal">
        <Card title="플랫폼별 거래 현황">
          <DataTable
            columns={[
              ["name", "플랫폼"],
              ["amount", "결제액", formatAmount],
              ["count", "거래 건수", (v) => `${formatCount(v)}건`],
            ]}
            rows={snapshot.byPlatform}
          />
        </Card>
        <Card title="지역별 결제 분포">
          <BarList items={snapshot.byRegion} valueKey="amount" formatter={formatAmount} />
        </Card>
      </div>
      <Card title="업종별 상세 데이터" caption="행을 선택하면 집계 내용을 확인할 수 있습니다">
        <DataTable
          columns={[
            ["name", "업종"],
            ["amount", "결제액", formatAmount],
            ["count", "거래 건수", (v) => `${formatCount(v)}건`],
            ["share", "비중", (v) => `${v.toFixed(1)}%`],
            ["growth", "성장률", (v) => `+${v.toFixed(1)}%`],
          ]}
          rows={snapshot.byIndustry}
          onRowClick={(row) =>
            onDetail(
              detail(`${row.name} 상세`, "선택 기간과 공통 필터를 적용한 업종별 시연 집계입니다.", [
                ["결제액", formatAmount(row.amount)],
                ["거래 건수", `${formatCount(row.count)}건`],
                ["비중", `${row.share.toFixed(1)}%`],
              ]),
            )
          }
        />
      </Card>
    </div>
  );
}

export function Forecast({ snapshot, horizon, onHorizonChange, onDetail }) {
  const multiplier = 1 + ((snapshot.growth / 100) * Number(horizon)) / 3;
  const last = snapshot.trend.at(-1)?.amount ?? 0;
  const forecastItems = [
    ...snapshot.trend.slice(-6),
    ...Array.from({ length: 3 }, (_, index) => ({
      label: `예측 ${index + 1}`,
      amount: Math.round(last * (1 + ((multiplier - 1) * (index + 1)) / 3)),
    })),
  ];
  return (
    <div className="report-section">
      <div className="report-section-intro">
        <div>
          <h2>미래 예측</h2>
          <p>과거 실측과 향후 전망을 비교하는 화면 구조입니다.</p>
        </div>
        <label>
          예측 기간{" "}
          <select value={horizon} onChange={(e) => onHorizonChange(e.target.value)}>
            <option value="1">1개월</option>
            <option value="3">3개월</option>
            <option value="6">6개월</option>
          </select>
        </label>
      </div>
      <div className="report-notice">
        예측선·범위·평가 수치는 UI 시연용 예시입니다. 실제 모델 학습이나 추론 결과가 아닙니다.
      </div>
      <Kpis
        items={[
          {
            icon: "↗",
            label: "예상 결제액",
            value: formatAmount(snapshot.amount * multiplier),
            note: `${horizon}개월 선택 · 시연 예시`,
          },
          {
            icon: "▦",
            label: "예상 거래량",
            value: `${formatCount(snapshot.count * multiplier)}건`,
            note: "시연용 증감률 적용",
          },
          {
            icon: "⌁",
            label: "업종 성장 전망",
            value: `+${((snapshot.growth * Number(horizon)) / 3).toFixed(1)}%`,
            note: "모델 산출값 아님",
          },
          { icon: "◇", label: "예측 구간", value: "±15%", note: "시각화 예시 범위" },
        ]}
      />
      <Card title="실측과 예측 비교" caption="실선: 과거 실측 예시 · 점선: 향후 예측 예시">
        <TrendChart items={forecastItems} forecast />
      </Card>
      <div className="report-grid-main equal">
        <Card title="업종별 매출 전망">
          <DataTable
            columns={[
              ["name", "업종"],
              ["amount", "현재 결제액", formatAmount],
              ["growth", "시연 성장률", (v) => `+${v.toFixed(1)}%`],
              [
                "forecast",
                "예상 결제액",
                (_, row) =>
                  formatAmount(row.amount * (1 + ((row.growth / 100) * Number(horizon)) / 3)),
              ],
            ]}
            rows={snapshot.byIndustry}
            onRowClick={(row) =>
              onDetail(
                detail(
                  `${row.name} 예측 예시`,
                  "실제 예측 모델이 연결되면 예측 기간·불확실성·평가 지표를 이 상세 영역에 표시합니다.",
                  [
                    ["현재 결제액", formatAmount(row.amount)],
                    [
                      "예상 결제액",
                      formatAmount(row.amount * (1 + ((row.growth / 100) * Number(horizon)) / 3)),
                    ],
                  ],
                ),
              )
            }
          />
        </Card>
        <Card title="모델 평가 지표" caption="실제 모델 연결 후 표시">
          <div className="report-model-placeholder">
            <span>◇</span>
            <strong>평가 결과 대기 중</strong>
            <p>MAE·MAPE 등 최종 지표는 모델 개발 후 확정합니다.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function Anomalies({ snapshot, onDetail }) {
  const [level, setLevel] = useState("all");
  const rows = snapshot.anomalies.filter((item) => level === "all" || item.level === level);
  return (
    <div className="report-section">
      <div className="report-section-intro">
        <div>
          <h2>이상징후 분석</h2>
          <p>일반적인 패턴에서 벗어난 거래와 변화 구간을 검토합니다.</p>
        </div>
        <label>
          위험 수준{" "}
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="all">전체</option>
            <option value="높음">높음</option>
            <option value="주의">주의</option>
            <option value="관찰">관찰</option>
          </select>
        </label>
      </div>
      <div className="report-notice">
        이상징후는 부정거래 확정이 아닌 추가 확인 대상입니다. 점수와 사례는 시연용입니다.
      </div>
      <Kpis
        items={[
          {
            icon: "◇",
            label: "탐지 사례",
            value: `${snapshot.anomalies.length}건`,
            note: "선택 조건 내 시연 사례",
          },
          {
            icon: "!",
            label: "높음",
            value: `${snapshot.anomalies.filter((item) => item.level === "높음").length}건`,
            note: "우선 검토 예시",
          },
          {
            icon: "↶",
            label: "환불 패턴",
            value: `${snapshot.anomalies.filter((item) => item.type.includes("환불")).length}건`,
            note: "환불 관련 시연 사례",
          },
          {
            icon: "▣",
            label: "최대 이상 점수",
            value: `${Math.max(0, ...snapshot.anomalies.map((item) => item.score))}점`,
            note: "모델 점수 아님",
          },
        ]}
      />
      <div className="report-grid-main equal">
        <Card title="이상징후 발생 추이" caption="날짜별 시연 사례">
          <div className="report-anomaly-timeline">
            {snapshot.trend.map((item, index) => {
              const anomaly = snapshot.anomalies[index % snapshot.anomalies.length];
              return (
                <div key={index}>
                  <span
                    style={{
                      height: `${25 + (item.amount / Math.max(...snapshot.trend.map((v) => v.amount))) * 85}%`,
                    }}
                    className={anomaly && index % 3 === 0 ? "flagged" : ""}
                  />
                  <small>{index + 1}</small>
                </div>
              );
            })}
          </div>
          <div className="report-legend">
            <span>
              <i className="report-swatch blue" />
              거래 흐름 예시
            </span>
            <span>
              <i className="report-swatch orange" />
              확인 지점 예시
            </span>
          </div>
        </Card>
        <Card title="위험 수준 분포">
          <BarList
            items={["높음", "주의", "관찰"].map((name, index) => ({
              name,
              amount: snapshot.anomalies.filter((item) => item.level === name).length,
              color: ["#f47b50", "#f2ad4d", "#83a8ef"][index],
            }))}
            valueKey="amount"
            formatter={(v) => `${v}건`}
          />
        </Card>
      </div>
      <Card title="이상징후 상세 내역" caption="행을 선택해 탐지 근거 예시를 확인하세요">
        <DataTable
          rows={rows}
          columns={[
            ["date", "발생일"],
            ["industry", "업종"],
            ["platform", "플랫폼"],
            ["type", "탐지 유형"],
            ["score", "이상 점수", (v) => `${v}점`],
            [
              "level",
              "위험 수준",
              (v) => <span className={`report-risk ${v === "높음" ? "high" : ""}`}>{v}</span>,
            ],
          ]}
          onRowClick={(row) =>
            onDetail(
              detail(row.type, row.detail, [
                ["업종", row.industry],
                ["지역", row.region],
                ["플랫폼", row.platform],
                ["이상 점수", `${row.score}점`],
              ]),
            )
          }
        />
      </Card>
    </div>
  );
}

export function Customers({ snapshot, onDetail }) {
  return (
    <div className="report-section">
      <div className="report-section-intro">
        <div>
          <h2>고객 분석</h2>
          <p>소비 패턴이 유사한 고객군을 비교하는 화면 구조입니다.</p>
        </div>
      </div>
      <div className="report-notice">
        일관된 고객 식별 데이터와 군집 모델이 확보되면 실제 결과로 교체합니다. 아래 군집은 UI 시연용
        예시입니다.
      </div>
      <Kpis
        items={[
          {
            icon: "♧",
            label: "시연 군집",
            value: `${snapshot.segments.length}개`,
            note: "실제 군집 수는 학습 결과에 따름",
          },
          {
            icon: "▦",
            label: "분석 거래",
            value: `${formatCount(snapshot.count)}건`,
            note: "고객 수와 구별된 거래 건수",
          },
          {
            icon: "▣",
            label: "평균 결제액",
            value: formatWon(snapshot.average),
            note: "선택 조건의 거래 기준",
          },
          { icon: "⌁", label: "고객 식별", value: "연동 대기", note: "실제 고객 단위 분석 미수행" },
        ]}
      />
      <div className="report-grid-main equal">
        <Card
          title="소비 패턴 군집 분포"
          caption="원 크기: 시연 비중 · 가로: 빈도 · 세로: 평균 결제액"
        >
          <SegmentPlot
            segments={snapshot.segments}
            onSelect={(row) =>
              onDetail(
                detail(row.name, "고객 식별 및 군집 모델 연동 후 실제 군집 특성으로 교체합니다.", [
                  ["시연 비중", `${row.share}%`],
                  ["거래 빈도", `월 ${row.frequency}회`],
                  ["평균 결제액", formatWon(row.average)],
                  ["주요 업종", row.focus],
                ]),
              )
            }
          />
        </Card>
        <Card title="군집별 비중">
          <BarList
            items={snapshot.segments.map((item) => ({
              name: item.name,
              share: item.share,
              color: item.color,
            }))}
            valueKey="share"
          />
        </Card>
      </div>
      <Card title="군집별 소비 특성 비교">
        <DataTable
          rows={snapshot.segments}
          columns={[
            ["name", "시연 군집"],
            ["share", "비중", (v) => `${v}%`],
            ["frequency", "월 거래 빈도", (v) => `${v}회`],
            ["average", "평균 결제액", formatWon],
            ["focus", "주요 소비 업종"],
          ]}
          onRowClick={(row) =>
            onDetail(
              detail(
                row.name,
                "이 군집의 소비 특성은 시연용 분류이며 실제 금융상품 추천이나 고객 판단에 사용하지 않습니다.",
                [
                  ["비중", `${row.share}%`],
                  ["주요 업종", row.focus],
                ],
              ),
            )
          }
        />
      </Card>
    </div>
  );
}

export function Fusion({ snapshot, filters, onDetail }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const source = snapshot.externalSources[sourceIndex];
  const comparison = source.internal.map((value, index) => ({
    label: `${index + 1}`,
    amount: value,
    external: source.external[index],
  }));
  return (
    <div className="report-section">
      <div className="report-section-intro">
        <div>
          <h2>융합 분석</h2>
          <p>결제 데이터와 공공 지표를 함께 보는 분석 화면입니다.</p>
        </div>
        <label>
          비교 주제{" "}
          <select value={sourceIndex} onChange={(e) => setSourceIndex(Number(e.target.value))}>
            {snapshot.externalSources.map((item, index) => (
              <option value={index} key={item.title}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="report-notice">
        공공 API와 실제 내부 데이터는 연결되지 않았습니다. 아래 출처·기준 시점과 수치는 화면 설계용
        예시입니다.
      </div>
      <div className="report-source-strip">
        <span>
          <b>외부 데이터 예시</b>
          {source.source}
        </span>
        <span>
          <b>기준 시점</b>
          {source.date}
        </span>
        <span>
          <b>분석 범위</b>
          {filters.region === "all" ? "전체 지역" : filters.region}
        </span>
      </div>
      <div className="report-grid-main">
        <Card title={source.title} caption="두 지표를 정규화한 비교 차트 예시">
          <div className="report-fusion-chart">
            {comparison.map((item, index) => (
              <div key={index}>
                <span className="internal" style={{ height: `${item.amount}%` }} />
                <span className="external" style={{ height: `${item.external}%` }} />
                <small>{item.label}</small>
              </div>
            ))}
          </div>
          <div className="report-legend">
            <span>
              <i className="report-swatch blue" />
              내부 결제 지표 예시
            </span>
            <span>
              <i className="report-swatch teal" />
              외부 공공 지표 예시
            </span>
          </div>
        </Card>
        <Card title="분석 관점">
          <div className="report-fusion-insight">
            <span>⌁</span>
            <h3>{source.insight}</h3>
            <p>관계의 방향과 강도는 실제 기간·지역·업종을 맞춘 데이터로 검증해야 합니다.</p>
            <button
              type="button"
              onClick={() =>
                onDetail(
                  detail(
                    source.title,
                    "외부 데이터의 출처, 갱신일, 정의, 결측 처리 방식과 내부 결제 데이터의 집계 기준을 함께 확인할 수 있도록 설계했습니다.",
                    [
                      ["외부 데이터", source.source],
                      ["기준 시점", source.date],
                      ["분석 지역", filters.region === "all" ? "전체" : filters.region],
                    ],
                  ),
                )
              }
            >
              분석 기준 보기 ↗
            </button>
          </div>
        </Card>
      </div>
      <Card title="외부 데이터 후보" caption="실제 연동 여부와 지표 정의는 추후 확정">
        <DataTable
          rows={snapshot.externalSources}
          columns={[
            ["title", "분석 주제"],
            ["source", "데이터 출처 예시"],
            ["date", "기준 시점"],
          ]}
          onRowClick={(row) => setSourceIndex(snapshot.externalSources.indexOf(row))}
        />
      </Card>
    </div>
  );
}
