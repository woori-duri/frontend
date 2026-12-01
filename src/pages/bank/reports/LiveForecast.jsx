/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 저장 모델의 예측과 같은 조건의 정보계 관측값을 구분해 표시합니다.
 */
import { useState } from "react";
import { entityName, SearchSelect } from "./ReportFilters.jsx";
import {
  Kpis,
  Meta,
  Panel,
  Result,
  Select,
  Source,
  Table,
  Timeline,
  count,
  dimensionLabel,
  kst,
  trainingPeriod,
  useAnalytics,
  won,
} from "./ReportUI.jsx";

const initial = { metric: "GROSS_SALES", horizon_days: "7", kind: "", id: "" };
const metrics = [
  ["GROSS_SALES", "총 결제액"],
  ["TRANSACTION_COUNT", "거래 건수"],
];
const scopeLabel = (selection) =>
  selection.kind ? dimensionLabel(selection.kind, selection.id) : "전체";

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 서버가 반환한 모델 버전의 실험 구분자로 실제 사용된 공공데이터를 판별합니다.
 */
export function forecastSources(version) {
  if (typeof version !== "string" || !/^forecast-[^+]+(?:\+[ABC])?$/.test(version)) return null;
  return version.match(/\+([ABC])$/)?.[1] ?? "A";
}

const inputs = {
  A: "정보계 결제 데이터",
  B: "정보계 결제 데이터 + 공휴일",
  C: "정보계 결제 데이터 + 공휴일 + 과거 기상 관측",
};

function ForecastResult({ query, selection, scope }) {
  const data = query.data;
  const end = data?.training_end_date;
  const observedStart = end
    ? new Date(Date.parse(end) - 13 * 86400000).toISOString().slice(0, 10)
    : undefined;
  const actual = useAnalytics(end ? "/payments" : null, {
    ...scope,
    start_date: observedStart,
    end_date: end,
    group_by: "DAY",
  });
  const items = data?.items ?? [];
  const isAmount = selection.metric === "GROSS_SALES";
  const display = isAmount ? won : count;
  const variant = forecastSources(data?.model_version);
  const rangeAvailable = items.some((row) => row.lower_bound != null || row.upper_bound != null);
  const observed = (actual.data?.items ?? []).map((row) => ({
    date: row.period,
    observed: row[isAmount ? "gross_sales" : "transaction_count"],
  }));
  const rows = [...observed, ...items.map((row) => ({ ...row, forecast: row.predicted_value }))];
  const total = items.reduce((sum, row) => sum + row.predicted_value, 0);
  const dates = items.length ? `${items[0].date} ~ ${items.at(-1).date}` : "";
  return (
    <Result query={query} empty={!items.length}>
      <div className="analytics-dashboard">
        <Panel className="span-8 analytics-forecast-result" title="일별 관측과 예측" note={dates}>
          <Kpis
            items={[
              [
                isAmount ? "예측 결제액 합계" : "예측 거래 건수 합계",
                display(total),
                `${items.length}일 예측`,
                isAmount ? total : undefined,
              ],
            ]}
          />
          <Timeline
            rows={rows}
            series={[
              ...(observed.length ? [["observed", "정보계 관측"]] : []),
              ["forecast", "모델 예측", true],
            ]}
            unit={isAmount ? "금액(원)" : "거래 건수(건)"}
            format={display}
            label="일별 관측값과 예측값"
            forecastStart={items[0]?.date}
            area={observed.length > 0}
            daySpacing
          />
          {end && (
            <Result
              query={actual}
              empty={!observed.length}
              emptyText="학습 종료일까지의 최근 14일에 표시할 관측값이 없습니다."
            />
          )}
          <details className="analytics-disclosure">
            <summary>일별 관측·예측 수치</summary>
            <Table
              rows={rows}
              label="일별 관측·예측 수치"
              columns={[
                ["날짜", (row) => row.date],
                ["정보계 관측", (row) => display(row.observed), true],
                ["모델 예측", (row) => display(row.forecast), true],
                ...(rangeAvailable
                  ? [
                      ["하한", (row) => display(row.lower_bound), true],
                      ["상한", (row) => display(row.upper_bound), true],
                    ]
                  : []),
              ]}
            />
          </details>
        </Panel>
        <Panel className="span-4" title="이번 예측에 사용된 자료">
          <p className="analytics-model-choice">
            {variant === "C"
              ? "공휴일 및 기상 관측 모델"
              : variant === "B"
                ? "공휴일 활용 모델"
                : variant === "A"
                  ? "내부 데이터 모델"
                  : "모델 입력 정보 미제공"}
          </p>
          {variant && (
            <ul className="analytics-input-list">
              <li>정보계 결제 데이터</li>
              {variant !== "A" && <li>공휴일 정보</li>}
              {variant === "C" && <li>전국 대표 과거 기상 관측</li>}
            </ul>
          )}
          <div className="analytics-micro-metrics">
            <div>
              <span>학습 종료일</span>
              <b>{end}</b>
            </div>
            <div>
              <span>예측 기간</span>
              <b>{items.length}일</b>
            </div>
          </div>
          <Meta>
            정보계 적재 기준 {kst(data?.data_as_of)} (KST) · 모델 {data?.model_version}.{" "}
            {rangeAvailable
              ? "표에서 예측 범위를 확인할 수 있습니다."
              : "API가 예측 상·하한과 모델 평가 지표를 제공하지 않습니다."}{" "}
            {inputs[variant]}
          </Meta>
        </Panel>
      </div>
    </Result>
  );
}

export default function LiveForecast() {
  const [draft, setDraft] = useState(initial);
  const [selection, setSelection] = useState(initial);
  const [period, setPeriod] = useState(trainingPeriod);
  const [appliedPeriod, setAppliedPeriod] = useState(trainingPeriod);
  const valid = period.start_date && period.end_date && period.start_date <= period.end_date;
  const scope = selection.kind ? { [selection.kind]: selection.id } : {};
  const catalog = useAnalytics(
    valid && draft.kind ? (draft.kind === "industry" ? "/industries" : "/platforms") : null,
    period,
  );
  const options = (catalog.data?.items ?? []).map((row) => [
    row[draft.kind],
    entityName(row, draft.kind),
  ]);
  const query = useAnalytics("/predictions", {
    ...appliedPeriod,
    ...scope,
    metric: selection.metric,
    horizon_days: selection.horizon_days,
  });
  const variant = forecastSources(query.data?.model_version);
  return (
    <div className="analytics-stack">
      <form
        className="analytics-filters"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid && (!draft.kind || draft.id)) {
            setSelection(draft);
            setAppliedPeriod(period);
          }
        }}
      >
        <div className="analytics-filter-status">
          <span>
            적용 조건{" "}
            <strong>
              {scopeLabel(selection)} · {metrics.find(([id]) => id === selection.metric)[1]} ·{" "}
              {selection.horizon_days}일
            </strong>
          </span>
          <Source model>
            {variant === "B" || variant === "C" ? "모델 연동 · 공공데이터 활용" : "저장 모델"}
          </Source>
        </div>
        <div className="analytics-fields">
          <label className="analytics-field">
            <span>학습 시작일</span>
            <input
              type="date"
              required
              value={period.start_date}
              onChange={(event) => {
                setPeriod({ ...period, start_date: event.target.value });
                setDraft({ ...draft, id: "" });
              }}
            />
          </label>
          <label className="analytics-field">
            <span>학습 종료일</span>
            <input
              type="date"
              required
              min={period.start_date}
              value={period.end_date}
              onChange={(event) => {
                setPeriod({ ...period, end_date: event.target.value });
                setDraft({ ...draft, id: "" });
              }}
            />
          </label>
          <Select
            label="예측 지표"
            value={draft.metric}
            options={metrics}
            onChange={(metric) => setDraft({ ...draft, metric })}
          />
          <Select
            label="예측 기간"
            value={draft.horizon_days}
            options={[
              ["7", "7일"],
              ["30", "30일"],
            ]}
            onChange={(horizon_days) => setDraft({ ...draft, horizon_days })}
          />
          <Select
            label="분석 단위"
            value={draft.kind}
            options={[
              ["", "전체"],
              ["industry", "업종"],
              ["platform_id", "플랫폼"],
            ]}
            onChange={(kind) => setDraft({ ...draft, kind, id: "" })}
          />
          {draft.kind && (
            <SearchSelect
              label={draft.kind === "industry" ? "업종" : "플랫폼"}
              value={draft.id}
              options={options}
              query={catalog}
              placeholder="선택"
              onChange={(id) => setDraft({ ...draft, id })}
            />
          )}
          <button
            type="submit"
            className="analytics-primary"
            disabled={!valid || Boolean(draft.kind && !draft.id)}
          >
            조회
          </button>
        </div>
        <p className="analytics-muted">
          학습 기간은 저장 모델과 일치해야 합니다. 적용 학습 기간 {appliedPeriod.start_date} ~{" "}
          {appliedPeriod.end_date}
        </p>
      </form>
      <ForecastResult
        key={JSON.stringify([appliedPeriod, selection])}
        query={query}
        selection={selection}
        scope={scope}
      />
    </div>
  );
}
