/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 저장된 예측 모델 API의 일별 결과와 실제 사용한 데이터 출처를 미래 예측 탭에 표시합니다.
 */
import { useEffect, useState } from "react";
import SourceBadge from "./SourceBadge.jsx";
import { getAnalytics } from "./analyticsApi.js";

const trainingPeriod = { start_date: "2026-06-01", end_date: "2026-11-27" };
const initialSelection = { metric: "GROSS_SALES", horizon_days: "7", kind: "all", id: "" };
const industryNames = {
  ACC: "숙박",
  AIR: "항공",
  DLV: "배달",
  PHM: "의약품",
  PRF: "문화·공연",
  TRV: "여행",
};
const number = (value, metric) => {
  if (value === null || value === undefined) return "제공되지 않음";
  const rounded = Math.round(Number(value));
  return `${rounded.toLocaleString("ko-KR")}${metric === "GROSS_SALES" ? "원" : "건"}`;
};
const statusText = {
  loading: "저장된 모델의 예측 결과를 불러오는 중입니다.",
  empty: "선택한 조건의 예측 결과가 없습니다.",
  error: "예측 API를 조회하지 못했습니다.",
  unsupported: "이 분석 단위에 학습된 모델이 없습니다.",
};

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 서버가 반환한 모델 버전의 실험 구분자로 예측에 사용된 입력 자료를 판별합니다.
 */
export function forecastSources(modelVersion) {
  if (typeof modelVersion !== "string" || !/^forecast-[^+]+(?:\+[ABC])?$/.test(modelVersion))
    return null;
  const variant = modelVersion.match(/\+([ABC])$/)?.[1] || "A";
  return {
    publicData: variant !== "A",
    labels: [
      "내부 결제 데이터",
      ...(variant === "B" || variant === "C" ? ["공휴일 정보"] : []),
      ...(variant === "C" ? ["과거 기상 관측 정보"] : []),
    ],
  };
}

function ForecastPanel({ title, note, state, children }) {
  return (
    <section className="report-card report-forecast-panel">
      <div className="report-card-head">
        <div>
          <h2>{title}</h2>
          {note && <small>{note}</small>}
        </div>
        <SourceBadge status={state.status} />
      </div>
      {state.status === "model" ? (
        children
      ) : (
        <p className="report-inline-empty" role={state.status === "error" ? "alert" : "status"}>
          {state.message || statusText[state.status]}
        </p>
      )}
    </section>
  );
}

function ForecastMetric({ title, value, note, state }) {
  return (
    <div className="report-kpi">
      <div className="report-kpi-top">
        <span>{title}</span>
        <SourceBadge status={state.status} />
      </div>
      <strong>
        {state.status === "model"
          ? value
          : state.status === "loading"
            ? "조회 중"
            : state.status === "empty"
              ? "데이터 없음"
              : state.status === "unsupported"
                ? "미지원"
                : "조회 오류"}
      </strong>
      <small>{note}</small>
    </div>
  );
}

export function ForecastChart({ items, metric }) {
  const width = Math.max(700, items.length * 30);
  const height = 250;
  const left = 70;
  const top = 20;
  const plotWidth = width - left - 20;
  const plotHeight = 185;
  const max = Math.max(1, ...items.map((item) => Number(item.predicted_value)));
  const barWidth = Math.max(10, Math.min(28, plotWidth / items.length - 3));
  return (
    <div className="report-forecast-chart-scroll">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        role="img"
        aria-label="일별 모델 예측값"
      >
        {[0, 1, 2, 3, 4].map((step) => {
          const y = top + (step * plotHeight) / 4;
          return (
            <g key={step}>
              <line x1={left} x2={width - 20} y1={y} y2={y} className="report-v2-gridline" />
              <text x={left - 8} y={y + 4} textAnchor="end">
                {Math.round((max * (4 - step)) / 4).toLocaleString("ko-KR")}
              </text>
            </g>
          );
        })}
        {items.map((item, index) => {
          const value = Number(item.predicted_value);
          const x = left + ((index + 0.5) * plotWidth) / items.length;
          const y = top + plotHeight * (1 - value / max);
          return (
            <g key={item.date}>
              <rect
                x={x - barWidth / 2}
                y={y}
                width={barWidth}
                height={top + plotHeight - y}
                rx="3"
                className="report-v2-bar"
              >
                <title>{`${item.date}: ${number(value, metric)}`}</title>
              </rect>
              {(items.length <= 7 || index % 5 === 0 || index === items.length - 1) && (
                <text x={x} y={height - 20} textAnchor="middle">
                  {item.date.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 학습 기간과 일치하는 요청만 보내고 조건 변경 시 오래된 예측 응답을 취소합니다.
 */
export default function LiveForecast() {
  const [draft, setDraft] = useState(initialSelection);
  const [selection, setSelection] = useState(initialSelection);
  const [catalog, setCatalog] = useState({ industries: [], platforms: [], error: "" });
  const [state, setState] = useState({ status: "loading", data: null, message: "" });

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getAnalytics("/industries", trainingPeriod, controller.signal),
      getAnalytics("/platforms", trainingPeriod, controller.signal),
    ])
      .then(([industries, platforms]) => {
        if (!controller.signal.aborted)
          setCatalog({ industries: industries.items, platforms: platforms.items, error: "" });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCatalog({
            industries: [],
            platforms: [],
            error: "필터 목록을 불러오지 못했습니다. 전체 예측은 조회할 수 있습니다.",
          });
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", data: null, message: "" });
    const params = {
      ...trainingPeriod,
      metric: selection.metric,
      horizon_days: selection.horizon_days,
    };
    if (selection.kind === "industry") params.industry = selection.id;
    if (selection.kind === "platform") params.platform_id = selection.id;
    getAnalytics("/predictions", params, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        if (
          !Array.isArray(data.items) ||
          !data.training_end_date ||
          !data.model_version ||
          !data.items.every(
            (item) =>
              typeof item.date === "string" &&
              typeof item.predicted_value === "number" &&
              Number.isFinite(item.predicted_value),
          )
        )
          throw new Error("예측 API 응답 형식이 올바르지 않습니다.");
        setState({ status: data.items.length ? "model" : "empty", data, message: "" });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({
          status:
            error.status === 422 && error.code === "INSUFFICIENT_DATA" ? "unsupported" : "error",
          data: null,
          message: error.message,
        });
      });
    return () => controller.abort();
  }, [selection]);

  const options =
    draft.kind === "industry"
      ? catalog.industries.map((item) => [
          item.industry,
          `${industryNames[item.industry] || item.industry} (${item.industry})`,
        ])
      : catalog.platforms.map((item) => [item.platform_id, item.platform_id]);
  const data = state.data;
  const items = data?.items || [];
  const total = items.reduce((sum, item) => sum + Number(item.predicted_value), 0);
  const unitLabel = selection.metric === "GROSS_SALES" ? "총 결제액 · 원" : "거래 건수 · 건";
  const rangeAvailable = items.some((item) => item.lower_bound != null && item.upper_bound != null);
  const sources = forecastSources(data?.model_version);

  return (
    <div className="report-section report-forecast-live">
      <div className="report-section-intro">
        <div>
          <h2>미래 예측</h2>
          <p>저장된 모델이 정보계 결제 데이터와 일치하는지 확인한 예측 결과입니다.</p>
        </div>
      </div>
      <div className="report-notice">
        로컬 DB의 테스트용 가상 거래 데이터로 학습했습니다. 기상 자료를 사용한 모델의 관측값은 실제
        거래 지역 날씨가 아닌 전국 대표 지표입니다.
      </div>
      <div className="report-filter-bar">
        <div className="report-filter-heading">
          <strong>예측 조건</strong>
          <small>
            현재 저장 모델은 학습 기간 2026-06-01~2026-11-27, 예측 기간 7일·30일을 지원합니다.
          </small>
        </div>
        <label className="report-filter">
          <span>지표</span>
          <select
            value={draft.metric}
            onChange={(e) => setDraft((current) => ({ ...current, metric: e.target.value }))}
          >
            <option value="GROSS_SALES">총 결제액</option>
            <option value="TRANSACTION_COUNT">거래 건수</option>
          </select>
        </label>
        <label className="report-filter">
          <span>기간</span>
          <select
            value={draft.horizon_days}
            onChange={(e) => setDraft((current) => ({ ...current, horizon_days: e.target.value }))}
          >
            <option value="7">7일</option>
            <option value="30">30일</option>
          </select>
        </label>
        <label className="report-filter">
          <span>분석 단위</span>
          <select
            value={draft.kind}
            onChange={(e) => setDraft((current) => ({ ...current, kind: e.target.value, id: "" }))}
          >
            <option value="all">전체</option>
            <option value="industry">업종</option>
            <option value="platform">플랫폼</option>
          </select>
        </label>
        {draft.kind !== "all" && (
          <label className="report-filter">
            <span>{draft.kind === "industry" ? "업종" : "플랫폼"}</span>
            <select
              value={draft.id}
              onChange={(e) => setDraft((current) => ({ ...current, id: e.target.value }))}
            >
              <option value="">선택</option>
              {options.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          className="report-apply"
          type="button"
          disabled={draft.kind !== "all" && !draft.id}
          onClick={() => setSelection({ ...draft })}
        >
          조건 적용
        </button>
      </div>
      {catalog.error && (
        <p className="report-forecast-note" role="status">
          {catalog.error}
        </p>
      )}
      <div className="report-kpis report-forecast-kpis">
        <ForecastMetric
          title={`예측 기간 ${selection.horizon_days}일 합계`}
          value={number(total, selection.metric)}
          note={unitLabel}
          state={state}
        />
        <ForecastMetric
          title="예측 일수"
          value={`${items.length}일`}
          note={items.length ? `${items[0].date} ~ ${items.at(-1).date}` : "응답 대기"}
          state={state}
        />
      </div>
      <ForecastPanel title="이번 예측의 입력 자료" note="응답의 모델 버전 기준" state={state}>
        {sources ? (
          <div className="report-forecast-sources">
            <strong>{sources.publicData ? "공공데이터 활용 모델" : "내부 데이터 모델"}</strong>
            <ul>
              {sources.labels.map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
            <small>단기·중기 기상예보는 이 예측 모델의 입력 자료에 포함되지 않습니다.</small>
          </div>
        ) : (
          <p className="report-forecast-note">이 모델 버전의 입력 자료를 확인할 수 없습니다.</p>
        )}
      </ForecastPanel>
      <ForecastPanel
        title={`일별 ${selection.metric === "GROSS_SALES" ? "결제액" : "거래 건수"} 예측`}
        note={unitLabel}
        state={state}
      >
        <ForecastChart items={items} metric={selection.metric} />
        <p className="report-forecast-note">
          예측 기간: {items[0]?.date} ~ {items.at(-1)?.date} · 데이터 기준일:{" "}
          {data?.training_end_date} ·{" "}
          {rangeAvailable
            ? "제공된 예측 범위는 아래 표에서 확인하세요."
            : "예측 상·하한은 현재 제공되지 않습니다."}
        </p>
      </ForecastPanel>
      <ForecastPanel
        title="일별 예측 상세"
        note="모델 응답 원본의 날짜·예측값·예측 범위"
        state={state}
      >
        <div className="report-table-scroll">
          <table className="report-table">
            <thead>
              <tr>
                <th scope="col">예측 날짜</th>
                <th scope="col">예측값</th>
                <th scope="col">하한</th>
                <th scope="col">상한</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.date}>
                  <td>{item.date}</td>
                  <td>{number(item.predicted_value, selection.metric)}</td>
                  <td>{number(item.lower_bound, selection.metric)}</td>
                  <td>{number(item.upper_bound, selection.metric)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ForecastPanel>
      {state.status === "model" && (
        <p className="report-forecast-note">
          모델 버전: {data.model_version} · 학습 데이터 종료일: {data.training_end_date}
        </p>
      )}
    </div>
  );
}
