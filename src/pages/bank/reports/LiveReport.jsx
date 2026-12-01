/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 정보계 통계 API의 결제·기업·카드·시간·정산 결과를 개별 상태와 함께 표시합니다.
 */
import { useEffect, useState } from "react";
import SourceBadge from "./SourceBadge.jsx";
import { getAnalytics } from "./analyticsApi.js";

const menus = [
  ["summary", "전체 요약"],
  ["payments", "결제·취소"],
  ["business", "업종·기업"],
  ["methods", "카드·결제수단"],
  ["time", "시간대"],
  ["settlement", "정산·입금"],
  ["cross", "교차 분석"],
];
const dimensions = [
  ["industry", "업종"],
  ["platform_id", "플랫폼"],
  ["merchant_id", "입점사"],
  ["payment_method", "결제수단"],
  ["card_issuer", "카드사"],
  ["card_type", "카드 유형"],
  ["card_owner_type", "개인·법인"],
  ["installment_months", "할부 개월"],
  ["easy_pay_provider", "간편결제"],
  ["weekday", "요일"],
  ["hour", "시간"],
];
const industryNames = {
  ACC: "숙박",
  AIR: "항공",
  DLV: "배달",
  PHM: "의약품",
  PRF: "문화·공연",
  TRV: "여행",
};
const codeNames = {
  CARD: "카드",
  EASY_PAY: "간편결제",
  WOORI: "우리카드",
  CREDIT: "신용",
  DEBIT: "체크",
  PERSONAL: "개인",
  CORPORATE: "법인",
};
const defaultRange = {
  start_date: "2026-06-01",
  end_date: "2026-11-27",
  industry: "all",
  platform_id: "all",
  merchant_id: "all",
};
const settlementDefault = { start_date: "2026-12-01", end_date: "2026-12-31" };
const money = (value) =>
  value == null
    ? "산출 불가"
    : `${Number(value).toLocaleString("ko-KR", { maximumFractionDigits: 0 })}원`;
const count = (value) =>
  value == null ? "산출 불가" : `${Number(value).toLocaleString("ko-KR")}건`;
const rate = (value) => (value == null ? "산출 불가" : `${Number(value).toFixed(1)}%`);
const label = (dimension, value) => {
  if (value == null) return "미확인";
  if (dimension === "industry") return `${industryNames[value] || value} (${value})`;
  if (dimension === "weekday")
    return ["월", "화", "수", "목", "금", "토", "일"][Number(value)] || value;
  if (dimension === "hour") return `${value}시`;
  if (dimension === "installment_months") return Number(value) === 0 ? "일시불" : `${value}개월`;
  return codeNames[value] || value;
};
const resourceStatus = (resource) => resource?.status || "loading";
const listStatus = (items) => (items?.length ? "db" : "empty");

function Metric({ title, value, resource, note }) {
  const status = resourceStatus(resource);
  return (
    <div className="report-live-metric">
      <div className="report-live-metric-head">
        <span>{title}</span>
        <SourceBadge status={status} />
      </div>
      <strong>
        {status === "db"
          ? value
          : status === "unsupported"
            ? "미지원"
            : status === "error"
              ? "조회 오류"
              : status === "empty"
                ? "데이터 없음"
                : "조회 중"}
      </strong>
      <small>{note}</small>
    </div>
  );
}

function Panel({ title, note, resource, children }) {
  const status = resourceStatus(resource);
  return (
    <section className="report-live-panel">
      <div className="report-live-panel-head">
        <div>
          <h3>{title}</h3>
          {note && <small>{note}</small>}
        </div>
        <SourceBadge status={status} />
      </div>
      {status === "db" ? (
        children
      ) : (
        <p className="report-v2-empty" role={status === "error" ? "alert" : "status"}>
          {status === "error"
            ? resource.error
            : status === "empty"
              ? "선택 조건의 데이터가 없습니다."
              : status === "unsupported"
                ? resource.error
                : "데이터를 불러오는 중입니다."}
        </p>
      )}
    </section>
  );
}

function Bars({ rows, dimension, valueKey = "gross_sales", formatter = money }) {
  const max = Math.max(1, ...rows.map((row) => Number(row[valueKey]) || 0));
  return (
    <div className="report-live-bars">
      {rows.map((row, index) => (
        <div
          className="report-live-bar"
          key={`${row[dimension]}-${index}`}
          title={`${label(dimension, row[dimension])}: ${formatter(row[valueKey])}`}
        >
          <span>{label(dimension, row[dimension])}</span>
          <div className="report-live-bar-track">
            <i style={{ width: `${(100 * (Number(row[valueKey]) || 0)) / max}%` }} />
          </div>
          <strong>{formatter(row[valueKey])}</strong>
        </div>
      ))}
    </div>
  );
}

function DataTable({ rows, columns }) {
  return (
    <div className="report-v2-table-scroll">
      <table className="report-v2-table">
        <thead>
          <tr>
            {columns.map(([key, title]) => (
              <th scope="col" key={key}>
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map(([key, , format]) => (
                <td key={key}>{format ? format(row[key], row) : (row[key] ?? "미확인")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const salesColumns = (key) => [
  [key, "구분", (value) => label(key, value)],
  ["gross_sales", "총 결제액", money],
  ["net_sales", "순매출액", money],
  ["transaction_count", "거래 건수", count],
  ["cancel_count", "취소 건수", count],
  ["average_payment_amount", "평균 결제액", money],
];
const breakdownRows = (resource) =>
  (resource?.data?.items || []).map((item) => ({
    ...item,
    ...Object.fromEntries(item.dimension_values.map(({ dimension, value }) => [dimension, value])),
  }));

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 필터별 지원 경로만 병렬 조회하고 이전 조회 응답이 최신 화면을 덮지 않게 취소합니다.
 */
export default function LiveReport() {
  const [menu, setMenu] = useState("summary");
  const [draft, setDraft] = useState(defaultRange);
  const [filters, setFilters] = useState(defaultRange);
  const [settlementDraft, setSettlementDraft] = useState(settlementDefault);
  const [settlementRange, setSettlementRange] = useState(settlementDefault);
  const [grain, setGrain] = useState("MONTH");
  const [cross, setCross] = useState(["industry", "payment_method"]);
  const [resources, setResources] = useState({});
  const [catalog, setCatalog] = useState({ industries: [], platforms: [], merchants: [] });

  useEffect(() => {
    const controller = new AbortController();
    const base = { start_date: filters.start_date, end_date: filters.end_date };
    Promise.all(
      ["industries", "platforms", "merchants"].map((path) =>
        getAnalytics(`/${path}`, base, controller.signal),
      ),
    )
      .then(([industries, platforms, merchants]) => {
        if (!controller.signal.aborted)
          setCatalog({
            industries: industries.items,
            platforms: platforms.items,
            merchants: merchants.items,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCatalog({ industries: [], platforms: [], merchants: [] });
      });
    return () => controller.abort();
  }, [filters.start_date, filters.end_date]);

  useEffect(() => {
    const controller = new AbortController();
    const period = { start_date: filters.start_date, end_date: filters.end_date };
    const common = {
      ...period,
      platform_id: filters.platform_id,
      merchant_id: filters.merchant_id,
      industry: filters.industry,
    };
    const noIndustry = filters.industry === "all";
    const noMerchant = filters.merchant_id === "all";
    const jobs = {
      summary: noIndustry
        ? [
            "/summary",
            { ...period, platform_id: filters.platform_id, merchant_id: filters.merchant_id },
          ]
        : null,
      industries: ["/industries", common],
      platforms: noMerchant
        ? [
            "/platforms",
            { ...period, platform_id: filters.platform_id, industry: filters.industry },
          ]
        : null,
      merchants: noMerchant
        ? [
            "/merchants",
            { ...period, platform_id: filters.platform_id, industry: filters.industry },
          ]
        : null,
      methods: ["/payment-methods", common],
      settlements: noIndustry
        ? [
            "/settlements",
            {
              ...settlementRange,
              platform_id: filters.platform_id,
              merchant_id: filters.merchant_id,
              group_by: grain,
            },
          ]
        : null,
      deposits:
        noIndustry && noMerchant
          ? ["/deposits", { ...settlementRange, platform_id: filters.platform_id }]
          : null,
      cross: ["/breakdown", { ...common, group_by: cross }],
      ...Object.fromEntries(
        ["DAY", "WEEK", "MONTH", "QUARTER"].map((name) => [
          `payments_${name}`,
          ["/payments", { ...common, group_by: name }],
        ]),
      ),
      ...Object.fromEntries(
        [
          "card_issuer",
          "card_type",
          "card_owner_type",
          "installment_months",
          "easy_pay_provider",
          "weekday",
          "hour",
        ].map((name) => [`breakdown_${name}`, ["/breakdown", { ...common, group_by: [name] }]]),
      ),
      weekdayHour: ["/breakdown", { ...common, group_by: ["weekday", "hour"] }],
      industryIssuer: ["/breakdown", { ...common, group_by: ["industry", "card_issuer"] }],
      merchantSales:
        noIndustry && filters.merchant_id !== "all"
          ? [
              `/merchants/${encodeURIComponent(filters.merchant_id)}/sales`,
              { ...period, platform_id: filters.platform_id, group_by: grain },
            ]
          : null,
      merchantSettlements:
        noIndustry && filters.merchant_id !== "all"
          ? [
              `/merchants/${encodeURIComponent(filters.merchant_id)}/settlements`,
              { ...settlementRange, platform_id: filters.platform_id, group_by: grain },
            ]
          : null,
    };
    setResources(
      Object.fromEntries(
        Object.entries(jobs).map(([key, job]) => [
          key,
          job
            ? { status: "loading" }
            : { status: "unsupported", error: "선택한 필터를 이 API에 적용할 수 없습니다." },
        ]),
      ),
    );
    for (const [key, job] of Object.entries(jobs)) {
      if (!job) continue;
      getAnalytics(job[0], job[1], controller.signal)
        .then((data) => {
          if (controller.signal.aborted) return;
          const empty = Array.isArray(data.items)
            ? !data.items.length
            : key === "summary" &&
              !data.sales.transaction_count &&
              !data.settlements.settlement_count;
          setResources((current) => ({
            ...current,
            [key]: { status: empty ? "empty" : "db", data },
          }));
        })
        .catch((error) => {
          if (!controller.signal.aborted)
            setResources((current) => ({
              ...current,
              [key]: { status: "error", error: error.message },
            }));
        });
    }
    return () => controller.abort();
  }, [filters, settlementRange, grain, cross]);

  const update = (setter, key, value) => setter((current) => ({ ...current, [key]: value }));
  const summary = resources.summary;
  const industryRows = resources.industries?.data?.items || [];
  const salesResource = filters.industry === "all" ? summary : resources.industries;
  const sales =
    filters.industry === "all"
      ? summary?.data?.sales
      : industryRows.find((row) => row.industry === filters.industry);
  const settlement = summary?.data?.settlements;
  const payments = resources[`payments_${grain}`];
  const methodRows = resources.methods?.data?.items || [];
  const issuerRows = breakdownRows(resources.breakdown_card_issuer);
  const woori = issuerRows.find((row) => row.card_issuer === "WOORI");
  const toggleCross = (name) =>
    setCross((current) =>
      current.includes(name)
        ? current.length > 1
          ? current.filter((item) => item !== name)
          : current
        : current.length < 2
          ? [...current, name]
          : current,
    );

  return (
    <div className="report-v2">
      <div className="report-v2-heading">
        <div>
          <span className="report-v2-eyebrow">INFORMATION DB ANALYTICS</span>
          <h2>종합 분석</h2>
          <p>
            {filters.start_date} ~ {filters.end_date} · 서울 날짜 기준
          </p>
          {summary?.data?.data_as_of && (
            <p>
              데이터 기준:{" "}
              {new Date(summary.data.data_as_of).toLocaleString("ko-KR", {
                timeZone: "Asia/Seoul",
              })}
            </p>
          )}
        </div>
      </div>
      <div className="report-filter-bar">
        <div className="report-filter-heading">
          <strong>정보계 조회 조건</strong>
          <small>코드와 ID는 실제 API 값입니다.</small>
        </div>
        <label className="report-filter">
          <span>시작일</span>
          <input
            type="date"
            value={draft.start_date}
            onChange={(e) => update(setDraft, "start_date", e.target.value)}
          />
        </label>
        <label className="report-filter">
          <span>종료일</span>
          <input
            type="date"
            value={draft.end_date}
            onChange={(e) => update(setDraft, "end_date", e.target.value)}
          />
        </label>
        <label className="report-filter">
          <span>업종</span>
          <select
            value={draft.industry}
            onChange={(e) => update(setDraft, "industry", e.target.value)}
          >
            <option value="all">전체</option>
            {catalog.industries.map((row) => (
              <option key={row.industry} value={row.industry}>
                {label("industry", row.industry)}
              </option>
            ))}
          </select>
        </label>
        <label className="report-filter">
          <span>플랫폼</span>
          <select
            value={draft.platform_id}
            onChange={(e) => update(setDraft, "platform_id", e.target.value)}
          >
            <option value="all">전체</option>
            {catalog.platforms.map((row) => (
              <option key={row.platform_id} value={row.platform_id}>
                {row.platform_id}
              </option>
            ))}
          </select>
        </label>
        <label className="report-filter">
          <span>입점사</span>
          <select
            value={draft.merchant_id}
            onChange={(e) => update(setDraft, "merchant_id", e.target.value)}
          >
            <option value="all">전체</option>
            {catalog.merchants
              .filter((row) => draft.platform_id === "all" || row.platform_id === draft.platform_id)
              .map((row) => (
                <option key={row.merchant_id} value={row.merchant_id}>
                  {row.merchant_id}
                </option>
              ))}
          </select>
        </label>
        <button
          className="report-apply"
          type="button"
          onClick={() => {
            if (draft.start_date && draft.end_date && draft.start_date <= draft.end_date)
              setFilters({ ...draft });
          }}
        >
          조건 적용
        </button>
      </div>
      <nav className="report-v2-menu" aria-label="종합 분석 세부 메뉴">
        {menus.map(([key, title]) => (
          <button
            key={key}
            type="button"
            className={menu === key ? "active" : ""}
            onClick={() => setMenu(key)}
          >
            {title}
          </button>
        ))}
      </nav>
      {menu === "summary" && (
        <>
          <div className="report-live-metrics">
            <Metric
              title="총 결제액"
              value={money(sales?.gross_sales)}
              resource={salesResource}
              note="취소 전 원승인액"
            />
            <Metric
              title="순매출액"
              value={money(sales?.net_sales)}
              resource={salesResource}
              note="총 결제액 − 취소 금액"
            />
            <Metric
              title="총 거래 건수"
              value={count(sales?.transaction_count)}
              resource={salesResource}
              note="승인일 기준"
            />
            <Metric
              title="평균 결제액"
              value={money(sales?.average_payment_amount)}
              resource={salesResource}
              note="승인 거래 기준"
            />
          </div>
          <div className="report-live-metrics">
            <Metric
              title="취소 금액"
              value={money(sales?.cancel_amount)}
              resource={salesResource}
              note="환불 완료액 아님"
            />
            <Metric
              title="취소 건수"
              value={count(sales?.cancel_count)}
              resource={salesResource}
              note="승인 집단 기준"
            />
            <Metric
              title="순매출 증감률"
              value={rate(sales?.sales_growth_rate)}
              resource={salesResource}
              note="동일 길이 직전 기간"
            />
            <Metric
              title="거래 건수 증감률"
              value={rate(sales?.transaction_growth_rate)}
              resource={salesResource}
              note="동일 길이 직전 기간"
            />
          </div>
          <div className="report-live-grid">
            <Panel title="월별 결제 추이" note="총 결제액 · 원" resource={resources.payments_MONTH}>
              <Bars rows={resources.payments_MONTH?.data?.items || []} dimension="period" />
            </Panel>
            <Panel title="업종별 결제액" note="총 결제액 · 원" resource={resources.industries}>
              <Bars rows={industryRows} dimension="industry" />
            </Panel>
          </div>
          <div className="report-live-metrics">
            <Metric
              title="정산 예정액"
              value={money(settlement?.scheduled_amount)}
              resource={summary}
              note="조회 기간 예정일 기준"
            />
            <Metric
              title="정산 보류액"
              value={money(settlement?.held_amount)}
              resource={summary}
              note="현재 보류 상태"
            />
            <Metric
              title="지급 완료액"
              value={money(settlement?.paid_amount)}
              resource={summary}
              note="완료일 기준"
            />
            <Metric
              title="정산 완료율"
              value={rate(settlement?.completion_rate)}
              resource={summary}
              note="API 미집계 시 산출 불가"
            />
          </div>
        </>
      )}
      {menu === "payments" && (
        <>
          <div className="report-live-actions">
            <label>
              집계 단위
              <select value={grain} onChange={(e) => setGrain(e.target.value)}>
                {["DAY", "WEEK", "MONTH", "QUARTER"].map((item) => (
                  <option key={item} value={item}>
                    {{ DAY: "일별", WEEK: "주별", MONTH: "월별", QUARTER: "분기별" }[item]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Panel title="기간별 총 결제액" note="승인일 기준 · 원" resource={payments}>
            <Bars rows={payments?.data?.items || []} dimension="period" />
          </Panel>
          <Panel
            title="기간별 거래·취소 현황"
            note="취소는 환불 완료와 다릅니다."
            resource={payments}
          >
            <DataTable
              rows={payments?.data?.items || []}
              columns={[["period", "기간 시작일"], ...salesColumns("period").slice(1)]}
            />
          </Panel>
        </>
      )}
      {menu === "business" && (
        <>
          <div className="report-live-grid">
            <Panel title="업종별 실적" resource={resources.industries}>
              <Bars rows={industryRows} dimension="industry" />
            </Panel>
            <Panel title="플랫폼별 실적" resource={resources.platforms}>
              <Bars rows={resources.platforms?.data?.items || []} dimension="platform_id" />
            </Panel>
          </div>
          <Panel title="업종별 상세" resource={resources.industries}>
            <DataTable rows={industryRows} columns={salesColumns("industry")} />
          </Panel>
          <Panel title="플랫폼별 상세" resource={resources.platforms}>
            <DataTable
              rows={resources.platforms?.data?.items || []}
              columns={salesColumns("platform_id")}
            />
          </Panel>
          <Panel
            title="입점사별 실적"
            note="입점사를 상단에서 선택하면 상세 매출과 정산을 조회합니다."
            resource={resources.merchants}
          >
            <DataTable
              rows={resources.merchants?.data?.items || []}
              columns={[["platform_id", "플랫폼"], ...salesColumns("merchant_id")]}
            />
          </Panel>
          {filters.merchant_id !== "all" && (
            <div className="report-live-grid">
              <Panel title="입점사 상세 매출" resource={resources.merchantSales}>
                <DataTable
                  rows={resources.merchantSales?.data?.items || []}
                  columns={[["period", "기간"], ...salesColumns("period").slice(1)]}
                />
              </Panel>
              <Panel title="입점사 상세 정산" resource={resources.merchantSettlements}>
                <DataTable
                  rows={resources.merchantSettlements?.data?.items || []}
                  columns={[
                    ["period", "기간"],
                    ["scheduled_amount", "예정액", money],
                    ["held_amount", "보류액", money],
                    ["paid_amount", "지급액", money],
                  ]}
                />
              </Panel>
            </div>
          )}
        </>
      )}
      {menu === "methods" && (
        <>
          <Panel
            title="결제수단별 거래"
            note="비중은 전체 승인 거래 건수 기준"
            resource={resources.methods}
          >
            <DataTable
              rows={methodRows}
              columns={[
                ["payment_method", "결제수단", (v) => label("payment_method", v)],
                ["transaction_count", "거래 건수", count],
                ["gross_sales", "총 결제액", money],
                ["share_rate", "거래 비중", rate],
              ]}
            />
          </Panel>
          <div className="report-live-grid">
            {[
              "card_issuer",
              "card_type",
              "card_owner_type",
              "installment_months",
              "easy_pay_provider",
            ].map((name) => (
              <Panel
                key={name}
                title={dimensions.find(([key]) => key === name)?.[1]}
                note="API 교차 분석 · 승인 거래 기준"
                resource={resources[`breakdown_${name}`]}
              >
                <DataTable
                  rows={breakdownRows(resources[`breakdown_${name}`])}
                  columns={[
                    [name, "구분", (v) => label(name, v)],
                    ["transaction_count", "거래 건수", count],
                    ["gross_sales", "총 결제액", money],
                    ["share_rate", "전체 거래 비중", rate],
                  ]}
                />
              </Panel>
            ))}
          </div>
          <Metric
            title="우리카드 거래 비중"
            value={rate(woori?.share_rate)}
            resource={resources.breakdown_card_issuer}
            note="전체 승인 거래 건수 기준 · 시장점유율 아님"
          />
          <Panel title="업종별 우리카드" resource={resources.industryIssuer}>
            <DataTable
              rows={breakdownRows(resources.industryIssuer).filter(
                (row) => row.card_issuer === "WOORI",
              )}
              columns={[
                ["industry", "업종", (v) => label("industry", v)],
                ["transaction_count", "거래 건수", count],
                ["gross_sales", "총 결제액", money],
              ]}
            />
          </Panel>
        </>
      )}
      {menu === "time" && (
        <div className="report-live-grid">
          {["weekday", "hour"].map((name) => (
            <Panel
              key={name}
              title={`${dimensions.find(([key]) => key === name)?.[1]}별 결제`}
              resource={resources[`breakdown_${name}`]}
            >
              <DataTable
                rows={breakdownRows(resources[`breakdown_${name}`])}
                columns={[
                  [name, "구분", (v) => label(name, v)],
                  ["transaction_count", "거래 건수", count],
                  ["gross_sales", "총 결제액", money],
                ]}
              />
            </Panel>
          ))}
          <Panel title="요일 × 시간대" note="서울 기준 승인 시각" resource={resources.weekdayHour}>
            <DataTable
              rows={breakdownRows(resources.weekdayHour)}
              columns={[
                ["weekday", "요일", (v) => label("weekday", v)],
                ["hour", "시간", (v) => label("hour", v)],
                ["transaction_count", "거래 건수", count],
              ]}
            />
          </Panel>
        </div>
      )}
      {menu === "settlement" && (
        <>
          <div className="report-live-notice">
            정산 예정일·지급 완료일·입금일 기준이 다릅니다. 12월 예정 건을 보려면 아래 기간을
            사용하세요.
          </div>
          <div className="report-live-actions">
            <label>
              정산 시작일
              <input
                type="date"
                value={settlementDraft.start_date}
                onChange={(e) => update(setSettlementDraft, "start_date", e.target.value)}
              />
            </label>
            <label>
              정산 종료일
              <input
                type="date"
                value={settlementDraft.end_date}
                onChange={(e) => update(setSettlementDraft, "end_date", e.target.value)}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (settlementDraft.start_date <= settlementDraft.end_date)
                  setSettlementRange({ ...settlementDraft });
              }}
            >
              정산 기간 적용
            </button>
          </div>
          <Panel
            title="정산 추이"
            note={`${settlementRange.start_date} ~ ${settlementRange.end_date} · 예정일과 지급 완료일 기준`}
            resource={resources.settlements}
          >
            <DataTable
              rows={resources.settlements?.data?.items || []}
              columns={[
                ["period", "기간"],
                ["settlement_count", "정산 건수", count],
                ["scheduled_amount", "예정액", money],
                ["held_amount", "보류액", money],
                ["paid_amount", "지급액", money],
                ["completion_rate", "완료율", rate],
                ["outstanding_amount", "미지급액", money],
              ]}
            />
          </Panel>
          <Panel
            title="PG별 성공 입금"
            note="현재 적재된 입금 12건은 모두 PENDING이므로 성공 입금 목록은 비어 있을 수 있습니다."
            resource={resources.deposits}
          >
            <DataTable
              rows={resources.deposits?.data?.items || []}
              columns={[
                ["pg_id", "PG"],
                ["deposit_amount", "성공 입금액", money],
                ["available_amount", "가용 잔액", money],
              ]}
            />
          </Panel>
        </>
      )}
      {menu === "cross" && (
        <>
          <div className="report-live-panel">
            <div className="report-live-panel-head">
              <h3>교차 분석 차원</h3>
              <small>1~2개 선택 · 지원하지 않는 추가 필터는 전송하지 않습니다.</small>
            </div>
            <div className="report-v2-dimensions">
              {dimensions.map(([key, title]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={cross.includes(key)}
                    disabled={!cross.includes(key) && cross.length >= 2}
                    onChange={() => toggleCross(key)}
                  />
                  {title}
                </label>
              ))}
            </div>
          </div>
          <Panel title="교차 분석 결과" note="API 제공 건수와 총 결제액" resource={resources.cross}>
            <DataTable
              rows={breakdownRows(resources.cross)}
              columns={[
                ...cross.map((name) => [
                  name,
                  dimensions.find(([key]) => key === name)?.[1],
                  (v) => label(name, v),
                ]),
                ["transaction_count", "거래 건수", count],
                ["gross_sales", "총 결제액", money],
                ["share_rate", "전체 거래 비중", rate],
                ["average_payment_amount", "평균 결제액", money],
              ]}
            />
          </Panel>
        </>
      )}
    </div>
  );
}
