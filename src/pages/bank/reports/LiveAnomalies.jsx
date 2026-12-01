/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 저장된 이상징후 모델의 탐지 목록, 추이와 개별 탐지 근거를 조회합니다.
 */
import { useEffect, useRef, useState } from "react";
import { EntityFields } from "./ReportFilters.jsx";
import {
  Bars,
  Kpis,
  Meta,
  Panel,
  PeriodForm,
  Result,
  Select,
  Source,
  Table,
  Timeline,
  count,
  dimensionLabel,
  kst,
  kstDay,
  number,
  paymentPeriod,
  trainingPeriod,
  useAnalytics,
} from "./ReportUI.jsx";

const metrics = {
  PAYMENT_AMOUNT: ["개별 결제액", "원"],
  INSTALLMENT_MONTHS: ["할부 기간", "개월"],
  WEEKLY_GROSS_SALES: ["주간 총 결제액", "원"],
  WEEKLY_TRANSACTION_COUNT: ["주간 거래 건수", "건"],
  WEEKLY_AVERAGE_AMOUNT: ["주간 평균 결제액", "원"],
  WEEKLY_CANCEL_RATE: ["주간 취소율", "%"],
  WEEKLY_VOLATILITY_RATIO: ["주간 변동계수", "배"],
  SETTLEMENT_OVERDUE_DAYS: ["정산 지연", "일"],
};
const metricName = (key) => metrics[key]?.[0] ?? key;
const measure = (value, metric) => number(value, metrics[metric]?.[1]);
const initial = { ...paymentPeriod, platform_id: "", merchant_id: "", industry: "" };

function DetectionDetails({ selection, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);
  const query = useAnalytics("/anomalies/" + encodeURIComponent(selection.anomaly_id));
  const data = query.data;
  return (
    <dialog ref={dialog} className="analytics-modal" aria-label="탐지 근거" onClose={onClose}>
      <div className="analytics-detail-head">
        <h3>탐지 근거</h3>
        <button type="button" onClick={() => dialog.current.close()}>
          상세 닫기
        </button>
      </div>
      <p className="analytics-muted">
        {kst(selection.detected_at)} (KST) · {selection.platform_id} ·{" "}
        {selection.merchant_id ?? "플랫폼 단위"}
      </p>
      <Result query={query}>
        {data && (
          <>
            <Kpis
              items={[
                [metricName(data.metric), measure(data.observed_value, data.metric), "관측값"],
                ["비교 기준값", measure(data.baseline_value, data.metric)],
                ["이상 점수", number(data.score)],
              ]}
            />
            <p className="analytics-highlight">{data.reason}</p>
            <Meta>
              탐지 ID {data.anomaly_id} · 모델 {data.model_version} · 정보계 적재 기준{" "}
              {kst(data.data_as_of)} (KST)
            </Meta>
          </>
        )}
      </Result>
    </dialog>
  );
}

function DetectionResults({ params }) {
  const query = useAnalytics("/anomalies", params);
  const [metric, setMetric] = useState("");
  const [order, setOrder] = useState("date");
  const [selection, setSelection] = useState(null);
  const items = query.data?.items ?? [];
  const byMetric = new Map();
  const byDay = new Map();
  for (const row of items) {
    const day = kstDay(row.detected_at);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
    byMetric.set(row.metric, (byMetric.get(row.metric) ?? 0) + 1);
  }
  const rows = items
    .filter((row) => !metric || row.metric === metric)
    .sort((a, b) =>
      order === "score" ? b.score - a.score : Date.parse(b.detected_at) - Date.parse(a.detected_at),
    );
  if (query.status !== "ready" || !items.length) {
    return (
      <Panel title="기간 내 탐지 결과">
        <Result
          query={query}
          empty={!items.length}
          emptyText="선택 기간과 조건에 해당하는 저장 탐지 결과가 없습니다."
        />
      </Panel>
    );
  }
  return (
    <>
      <Panel title="검토 현황" className="analytics-review-summary">
        <Kpis
          items={[
            ["검토 대상", count(items.length), "탐지 레코드 기준"],
            ["탐지 지표", number(byMetric.size, "개"), "서로 다른 탐지 지표"],
            ["탐지 발생일", number(byDay.size, "일"), "한국 시간 기준"],
          ]}
        />
      </Panel>
      <div className="analytics-split">
        <Panel title="일별 탐지 건수" note="조회 기간 전체 · 한국 시간 기준">
          <Timeline
            rows={[...byDay]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([date, detections]) => ({ date, detections }))}
            series={[["detections", "탐지 건수"]]}
            unit="탐지 건수(건)"
            format={count}
            label="일별 탐지 건수"
            daySpacing
            connect={false}
            dateRange={[params.start_date, params.end_date]}
          />
        </Panel>
        <Panel title="탐지 지표별 분포" note="건수 내림차순">
          <Bars
            rows={[...byMetric]
              .sort((a, b) => b[1] - a[1])
              .map(([key, value]) => [metricName(key), value])}
            format={count}
            label="탐지 지표별 분포"
            max={items.length}
          />
        </Panel>
      </div>
      <Panel
        title="탐지 목록"
        action={
          <div className="analytics-inline-control">
            <Select
              label="목록 지표"
              value={metric}
              options={[["", "전체"], ...[...byMetric.keys()].map((id) => [id, metricName(id)])]}
              onChange={(value) => {
                setMetric(value);
                setSelection(null);
              }}
            />
            <Select
              label="정렬"
              value={order}
              options={[
                ["date", "최근 탐지순"],
                ["score", "점수 높은 순"],
              ]}
              onChange={setOrder}
            />
          </div>
        }
      >
        <Table
          key={metric + order}
          label="탐지 목록"
          rows={rows}
          columns={[
            ["탐지 시각 (KST)", (row) => kst(row.detected_at)],
            ["대상", (row) => row.merchant_id ?? row.platform_id],
            ["탐지 지표", (row) => metricName(row.metric)],
            ["관측값", (row) => measure(row.observed_value, row.metric), true],
            ["비교 기준값", (row) => measure(row.baseline_value, row.metric), true],
            ["이상 점수", (row) => number(row.score), true],
            [
              "상세",
              (row) => (
                <button
                  type="button"
                  aria-expanded={selection?.anomaly_id === row.anomaly_id}
                  onClick={() => setSelection(row)}
                >
                  근거 보기
                </button>
              ),
            ],
          ]}
        />
        {selection && (
          <DetectionDetails
            key={selection.anomaly_id}
            selection={selection}
            onClose={() => setSelection(null)}
          />
        )}
      </Panel>
      <Meta>
        모델 {query.data.model_version} · 정보계 적재 기준 {kst(query.data.data_as_of)} (KST)
      </Meta>
    </>
  );
}

export default function LiveAnomalies() {
  const [draft, setDraft] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const update = (key, value) =>
    setDraft({
      ...draft,
      [key]: value,
      ...(key === "platform_id" || key === "industry" ? { merchant_id: "" } : {}),
      ...(key === "industry" ? { platform_id: "" } : {}),
    });
  return (
    <div className="analytics-stack">
      <PeriodForm
        draft={draft}
        setDraft={setDraft}
        applied={applied}
        onApply={setApplied}
        source={<Source model>저장된 탐지 결과</Source>}
        scope={[
          applied.industry && dimensionLabel("industry", applied.industry),
          applied.platform_id,
          applied.merchant_id,
        ].filter(Boolean)}
        presets={[
          ["11월 결제", paymentPeriod],
          ["6–11월 결제", trainingPeriod],
        ]}
      >
        <EntityFields
          draft={draft}
          applied={applied}
          update={update}
          industry
          merchant
          requirePlatform
        />
      </PeriodForm>

      <p className="analytics-muted">
        규칙 및 통계 모델이 선별한 검토 후보입니다. 이상 점수는 사기 확률을 의미하지 않습니다.
      </p>
      <DetectionResults key={JSON.stringify(applied)} params={applied} />
    </div>
  );
}
