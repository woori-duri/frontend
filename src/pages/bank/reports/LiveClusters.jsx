/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 입점사와 개별 결제의 최신 군집 분포 및 서버가 제공하는 군집 상세를 표시합니다.
 */
import { useState } from "react";
import { ClusterFeature, ClusterProfiles, ClusterShare, IndustryShares } from "./ClusterCharts.jsx";
import {
  Bars,
  Meta,
  Panel,
  Result,
  Select,
  Source,
  Table,
  dimensionLabel,
  kst,
  number,
  percent,
  useAnalytics,
} from "./ReportUI.jsx";

const metricLabels = {
  total_amount: "총 승인 결제액",
  transaction_count: "거래 건수",
  average_amount: "평균 결제액",
  industry_amount_index: "업종 대비 결제액",
  growth_rate: "순결제 성장률",
  volatility: "순결제 변동계수",
  active_day_rate: "거래일 비율",
  cancel_rate: "취소율",
  credit_share: "신용카드 비중",
  installment_share: "할부 비중",
  easy_pay_share: "간편결제 비중",
  woori_share: "우리카드 비중",
  amount: "결제액",
  installment_months: "할부 개월 수",
  easy_pay: "간편결제 비중",
};
const categoryLabels = {
  industry: "업종",
  card_issuer: "카드사",
  card_type: "카드 유형",
  card_owner_type: "개인·법인",
  payment_method: "결제수단",
  weekday: "요일",
  time_band: "시간 구간",
};
const metricName = (key) => metricLabels[key] ?? key;
const formatMetric = (n, unit) => number(n, unit === "KRW" ? "원" : unit);
const label = (row) => `군집 ${row.cluster_id} · ${row.name}`;

function ClusterDetails({ cluster, unit }) {
  const [category, setCategory] = useState(Object.keys(cluster.categorical_counts)[0]);
  const [search, setSearch] = useState("");
  const numeric = Object.entries(cluster.numeric).map(([id, summary]) => ({ id, ...summary }));
  const categories = Object.keys(cluster.categorical_counts);
  const distribution = Object.entries(cluster.categorical_counts[category] ?? {})
    .sort((a, b) => b[1] - a[1])
    .map(([key, size]) => [dimensionLabel(category, key), size]);
  const members = cluster.merchants?.filter((row) =>
    `${row.platform_id} ${row.merchant_id}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <Panel title={label(cluster)} note={cluster.insight}>
      {cluster.description?.length > 0 && (
        <ul className="analytics-notes">
          {cluster.description.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
      <details className="analytics-disclosure">
        <summary>수치 특성 상세</summary>
        <Table
          label="군집 내 수치 특성"
          rows={numeric}
          pageSize={15}
          columns={[
            ["특성", (row) => metricName(row.id)],
            ["유효 표본", (row) => number(row.valid_count, unit), true],
            ["평균", (row) => formatMetric(row.mean, row.unit), true],
            ["중앙값", (row) => formatMetric(row.median, row.unit), true],
            ["하위 25%", (row) => formatMetric(row.p25, row.unit), true],
            ["상위 25% 경계", (row) => formatMetric(row.p75, row.unit), true],
          ]}
        />
      </details>
      {categories.length > 0 && (
        <div className="analytics-detail">
          <div className="analytics-detail-head">
            <h4>범주별 구성</h4>
            <Select
              label="분류"
              value={category}
              options={categories.map((id) => [id, categoryLabels[id] ?? id])}
              onChange={setCategory}
            />
          </div>
          <Bars
            rows={distribution}
            label="선택 범주별 분포"
            format={(value) => number(value, unit)}
          />
        </div>
      )}
      {members && (
        <details className="analytics-disclosure">
          <summary>소속 입점사 · {number(cluster.merchants.length, unit)}</summary>
          <div className="analytics-detail">
            <div className="analytics-detail-head">
              <label className="analytics-field">
                <span>ID 검색</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>
            <Table
              key={search}
              label="소속 입점사"
              rows={members}
              columns={[
                ["플랫폼 ID", (row) => row.platform_id],
                ["입점사 ID", (row) => row.merchant_id],
              ]}
            />
          </div>
        </details>
      )}
    </Panel>
  );
}

function ClusterResults({ data, isMerchant }) {
  const [selected, setSelected] = useState(String(data.items[0].cluster_id));
  const unit = isMerchant ? "곳" : "건";
  const summaryMetric = isMerchant ? "average_amount" : "amount";
  const clusters = data.items;
  const cluster = clusters.find((item) => String(item.cluster_id) === selected);
  return (
    <>
      <ClusterProfiles clusters={clusters} unit={unit} selected={selected} onSelect={setSelected} />
      <div className="analytics-split analytics-cluster-split">
        <ClusterShare clusters={clusters} unit={unit} />
        <ClusterFeature clusters={clusters} defaultMetric={summaryMetric} metricName={metricName} />
      </div>
      <details className="analytics-disclosure analytics-comparison">
        <summary>군집 비교표</summary>
        <Table
          label="군집 비교"
          rows={clusters}
          columns={[
            ["군집", label],
            ["표본", (row) => number(row.count, unit), true],
            ["비중", (row) => percent(row.share * 100), true],
            [
              `평균 ${metricName(summaryMetric)}`,
              (row) =>
                formatMetric(row.numeric[summaryMetric]?.mean, row.numeric[summaryMetric]?.unit),
              true,
            ],
            [
              "상세",
              (row) => (
                <button
                  type="button"
                  aria-pressed={String(row.cluster_id) === selected}
                  onClick={() => setSelected(String(row.cluster_id))}
                >
                  특성 보기
                </button>
              ),
            ],
          ]}
        />
      </details>
      <div id="analytics-selected-cluster">
        <ClusterDetails key={selected} cluster={cluster} unit={unit} />
      </div>
      {!isMerchant && (
        <Panel title="업종별 군집 분포" note="비중의 분모는 각 업종의 전체 분석 거래입니다.">
          <IndustryShares rows={data.industry_distribution ?? []} clusters={clusters} />
          <details className="analytics-disclosure">
            <summary>업종별 거래 건수와 비중</summary>
            <Table
              label="업종별 군집 분포"
              rows={data.industry_distribution ?? []}
              columns={[
                ["업종", (row) => dimensionLabel("industry", row.industry)],
                ["군집", (row) => `군집 ${row.cluster_id}`],
                ["거래 건수", (row) => number(row.count, unit), true],
                ["업종 내 비중", (row) => percent(row.share_within_industry * 100), true],
              ]}
            />
          </details>
        </Panel>
      )}
    </>
  );
}

export default function LiveClusters({ kind }) {
  const query = useAnalytics("/clusters/" + kind);
  const data = query.data;
  const isMerchant = kind === "merchants";
  return (
    <div className="analytics-stack">
      <div className="analytics-filter-status">
        <span>
          {data
            ? `분석 표본 ${number(data.sample_count, isMerchant ? "곳" : "건")} · 학습 ${data.training_start_date} ~ ${data.training_end_date}`
            : "최신 배치 조회"}
        </span>
        <Source model>저장 모델</Source>
      </div>
      <p className="analytics-muted">
        {isMerchant
          ? "학습 기간 전체에서 플랫폼·입점사별 특성을 집계했습니다."
          : "결제 한 건을 분석 단위로 사용합니다. 상세에는 군집별 거래 특성 집계를 표시합니다."}
      </p>
      <Result query={query} empty={!data?.items?.length}>
        {data?.items?.length > 0 && (
          <ClusterResults key={data.model_version} data={data} isMerchant={isMerchant} />
        )}
      </Result>
      {data && (
        <Meta>
          배치 {data.model_version} · 정보계 적재 기준 {kst(data.data_as_of)} (KST)
        </Meta>
      )}
    </div>
  );
}
