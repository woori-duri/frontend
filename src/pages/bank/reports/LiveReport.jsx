/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 정보계의 결제·정산 추이, 거래 구성과 사용자 정의 교차 분석을 조회합니다.
 */
import { useState } from "react";
import ReportOverview from "./ReportOverview.jsx";
import { EntityFields, SearchSelect } from "./ReportFilters.jsx";
import {
  Bars,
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
  dimensions,
  grains,
  kst,
  paymentPeriod,
  percent,
  trainingPeriod,
  useAnalytics,
  won,
} from "./ReportUI.jsx";

const menus = [
  ["summary", "전체 요약"],
  ["business", "업종·기업"],
  ["methods", "카드·결제수단"],
  ["time", "요일·시간대"],
  ["settlements", "정산·입금"],
  ["cross", "교차 분석"],
];
const settlementPeriod = { start_date: "2026-12-01", end_date: "2026-12-31" };
const all = [["", "전체"]];
const presets = [
  ["11월 결제", paymentPeriod],
  ["6–11월 결제", trainingPeriod],
];
const paymentSeries = [
  ["gross_sales", "총 결제액"],
  ["net_sales", "순결제액", true],
];
const settlementSeries = [
  ["scheduled_amount", "정산 예정액"],
  ["paid_amount", "지급 완료액", true],
];
const paymentColumns = [
  ["총 결제액", (row) => won(row.gross_sales), true],
  ["순결제액", (row) => won(row.net_sales), true],
  ["거래 건수", (row) => count(row.transaction_count), true],
  ["평균 승인액", (row) => won(row.average_payment_amount), true],
];
const settlementColumns = [
  ["정산 예정액", (row) => won(row.scheduled_amount), true],
  ["지급 완료액", (row) => won(row.paid_amount), true],
  ["예정 건수", (row) => count(row.settlement_count), true],
  ["보류액", (row) => won(row.held_amount), true],
  ["플랫폼 수수료", (row) => won(row.platform_fee_amount), true],
];
const byAmount = (a, b) => b.gross_sales - a.gross_sales;
const groupNames = Object.fromEntries(dimensions);

function SeriesPanel({ title, note, query, series, columns }) {
  const items = query.data?.items ?? [];
  return (
    <Panel title={title} note={note}>
      <Result query={query} empty={!items.length}>
        <Timeline
          rows={items.map((row) => ({ ...row, date: row.period }))}
          series={series}
          unit="금액(원)"
          format={won}
          label={title}
          daySpacing
        />
        <details className="analytics-disclosure">
          <summary>기간별 수치</summary>
          <Table
            label={title}
            rows={items}
            columns={[["집계 구간 시작일", (row) => row.period], ...columns]}
          />
        </details>
      </Result>
    </Panel>
  );
}

function MerchantDetail({ row, params, onClose }) {
  const [grain, setGrain] = useState("DAY");
  const path = `/merchants/${encodeURIComponent(row.merchant_id)}`;
  const detailParams = {
    start_date: params.start_date,
    end_date: params.end_date,
    platform_id: row.platform_id,
    group_by: grain,
  };
  const sales = useAnalytics(path + "/sales", detailParams);
  const settlements = useAnalytics(path + "/settlements", detailParams);
  return (
    <div className="analytics-detail">
      <div className="analytics-detail-head">
        <h3>
          {row.merchant_id} · {row.platform_id}
        </h3>
        <div className="analytics-inline-control">
          <Select label="상세 집계 단위" value={grain} options={grains} onChange={setGrain} />
          <button type="button" onClick={onClose}>
            상세 닫기
          </button>
        </div>
      </div>
      <SeriesPanel
        title="입점사 결제"
        query={sales}
        series={paymentSeries}
        columns={paymentColumns}
      />
      <SeriesPanel
        title="입점사 정산"
        query={settlements}
        series={settlementSeries}
        columns={settlementColumns}
      />
    </div>
  );
}

function Business({ params }) {
  const [type, setType] = useState("industries");
  const [merchant, setMerchant] = useState(null);
  const query = useAnalytics("/" + type, params);
  const rows = [...(query.data?.items ?? [])].sort(byAmount);
  const name = (row) =>
    type === "industries"
      ? dimensionLabel("industry", row.industry)
      : type === "platforms"
        ? row.platform_id
        : row.merchant_id;
  const columns = [
    ["분류", name],
    ...(type === "merchants" ? [["플랫폼", (row) => row.platform_id]] : []),
    ...paymentColumns,
    ...(!params.industry && type === "merchants"
      ? [
          [
            "상세",
            (row) => (
              <button
                type="button"
                aria-expanded={merchant === row}
                onClick={() => setMerchant(row)}
              >
                추이 보기
              </button>
            ),
          ],
        ]
      : []),
  ];
  return (
    <>
      <Panel
        title="분류별 결제 실적"
        note="총 결제액 내림차순"
        action={
          <Select
            label="집계 기준"
            value={type}
            options={[
              ["industries", "업종"],
              ["platforms", "플랫폼"],
              ["merchants", "입점사"],
            ]}
            onChange={(value) => {
              setType(value);
              setMerchant(null);
            }}
          />
        }
      >
        <Result query={query} empty={!rows.length}>
          {type !== "merchants" && (
            <Bars
              label="상위 분류 결제액"
              rows={rows.slice(0, 8).map((row) => [name(row), row.gross_sales])}
              format={won}
            />
          )}
          {type === "merchants" ? (
            <Table key={type} label="분류별 결제 실적" rows={rows} columns={columns} />
          ) : (
            <details className="analytics-disclosure" key={type}>
              <summary>분류별 상세 수치</summary>
              <Table label="분류별 결제 실적" rows={rows} columns={columns} />
            </details>
          )}
          <Meta>정보계 적재 기준 {kst(query.data?.data_as_of)} (KST)</Meta>
        </Result>
      </Panel>
      {merchant && (
        <MerchantDetail row={merchant} params={params} onClose={() => setMerchant(null)} />
      )}
    </>
  );
}

function TimeMatrix({ rows }) {
  const counts = new Map(
    rows.map((row) => [
      row.dimension_values.map(({ value }) => value).join(":"),
      row.transaction_count,
    ]),
  );
  const largest = Math.max(1, ...counts.values());
  const hours = Array.from({ length: 24 }, (_, hour) => hour);
  return (
    <div
      className="analytics-table-scroll analytics-time-matrix"
      tabIndex={0}
      role="region"
      aria-label="요일·시간대별 거래 건수"
    >
      <table>
        <caption>한국 시간 기준 · 거래 건수(건)</caption>
        <thead>
          <tr>
            <th scope="col">요일</th>
            {hours.map((hour) => (
              <th scope="col" key={hour}>
                {hour}시
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 7 }, (_, weekday) => (
            <tr key={weekday}>
              <th scope="row">{dimensionLabel("weekday", weekday)}</th>
              {hours.map((hour) => {
                const value = counts.get(`${weekday}:${hour}`) ?? 0;
                return (
                  <td
                    key={hour}
                    style={
                      value
                        ? {
                            backgroundColor: `rgba(35, 128, 197, ${0.08 + (0.25 * value) / largest})`,
                          }
                        : undefined
                    }
                  >
                    {value}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Breakdown({
  params,
  groups,
  title,
  direct = false,
  cardIssuer = false,
  chronological = false,
  chart = false,
  matrix = false,
}) {
  const query = useAnalytics(
    direct ? "/payment-methods" : "/breakdown",
    direct ? params : { ...params, group_by: groups },
  );
  const rows = [...(query.data?.items ?? [])].sort(
    chronological
      ? (a, b) => Number(a.dimension_values[0].value) - Number(b.dimension_values[0].value)
      : (a, b) => b.transaction_count - a.transaction_count,
  );
  const cells = (row) =>
    direct
      ? [dimensionLabel("payment_method", row.payment_method)]
      : row.dimension_values.map(({ dimension, value }) => dimensionLabel(dimension, value));
  const woori = cardIssuer ? rows.find((row) => row.dimension_values[0].value === "WOORI") : null;
  const table = (
    <Table
      label={title}
      rows={rows}
      columns={[
        ...groups.map((group, index) => [groupNames[group], (row) => cells(row)[index]]),
        ["거래 건수", (row) => count(row.transaction_count), true],
        ["건수 비중", (row) => percent(row.share_rate), true],
        ["총 결제액", (row) => won(row.gross_sales), true],
        ...(!direct ? [["평균 승인액", (row) => won(row.average_payment_amount), true]] : []),
      ]}
    />
  );
  return (
    <Panel title={title} note="비중은 조회 거래 건수 기준">
      <Result query={query} empty={!rows.length}>
        {woori && (
          <p className="analytics-highlight">
            우리카드{" "}
            <strong>
              {count(woori.transaction_count)} · {percent(woori.share_rate)}
            </strong>
          </p>
        )}
        {chart && (
          <Bars
            rows={(chronological ? rows : rows.slice(0, 8)).map((row) => [
              cells(row).join(" / "),
              row.transaction_count,
            ])}
            label={title}
            format={count}
          />
        )}
        {matrix && <TimeMatrix rows={rows} />}
        {chart || matrix ? (
          <details className="analytics-disclosure">
            <summary>상세 수치</summary>
            {table}
          </details>
        ) : (
          table
        )}
        <Meta>정보계 적재 기준 {kst(query.data?.data_as_of)} (KST)</Meta>
      </Result>
    </Panel>
  );
}

const methodOptions = [["payment_method", "결제수단"], ...dimensions.slice(4, 9)];
function Methods({ params, initialMetric = "card_issuer" }) {
  const [metric, setMetric] = useState(initialMetric);
  return (
    <>
      <div className="analytics-inline-control">
        <Select label="분석 기준" value={metric} options={methodOptions} onChange={setMetric} />
      </div>
      <Breakdown
        key={metric}
        params={params}
        groups={[metric]}
        title={groupNames[metric] + "별 이용 현황"}
        direct={metric === "payment_method"}
        cardIssuer={metric === "card_issuer"}
        chart
      />
    </>
  );
}

function TimePatterns({ params }) {
  const [metric, setMetric] = useState("both");
  return (
    <>
      <div className="analytics-inline-control">
        <Select
          label="분석 기준"
          value={metric}
          options={[
            ["weekday", "요일별"],
            ["hour", "시간대별"],
            ["both", "요일 × 시간대"],
          ]}
          onChange={setMetric}
        />
      </div>
      <Breakdown
        key={metric}
        params={params}
        groups={metric === "both" ? ["weekday", "hour"] : [metric]}
        title={metric === "both" ? "요일 × 시간대 결제" : groupNames[metric] + "별 결제"}
        chronological={metric !== "both"}
        chart={metric !== "both"}
        matrix={metric === "both"}
      />
    </>
  );
}

function Cross({ params }) {
  const [first, setFirst] = useState("industry");
  const [second, setSecond] = useState("payment_method");
  const groups = second ? [first, second] : [first];
  return (
    <>
      <div className="analytics-inline-control">
        <Select
          label="기본 분류"
          value={first}
          options={dimensions}
          onChange={(value) => {
            setFirst(value);
            if (value === second) setSecond("");
          }}
        />
        <Select
          label="추가 분류"
          value={second}
          options={[["", "선택 안 함"], ...dimensions.filter(([id]) => id !== first)]}
          onChange={setSecond}
        />
      </div>
      <Breakdown
        key={groups.join(":")}
        params={params}
        groups={groups}
        title={groups.map((id) => groupNames[id]).join(" × ")}
      />
    </>
  );
}

function Settlements({ params, grain }) {
  const [recipient, setRecipient] = useState("");
  const [pg, setPg] = useState("");
  const settled = useAnalytics("/settlements", {
    ...params,
    group_by: grain,
    recipient_type: recipient,
  });
  const pgList = useAnalytics("/deposits", params);
  const filtered = useAnalytics(pg ? "/deposits" : null, { ...params, pg_id: pg });
  const deposits = pg ? filtered : pgList;
  const rows = deposits.data?.items ?? [];
  return (
    <>
      <div className="analytics-inline-control">
        <Select
          label="정산 수취 주체"
          value={recipient}
          options={[...all, ["PLATFORM", "플랫폼"], ["MERCHANT", "입점사"]]}
          onChange={setRecipient}
        />
      </div>
      <SeriesPanel
        title="정산 예정·지급 추이"
        note="정산 예정일과 성공 지급일 기준 · 수취 주체 조건 적용"
        query={settled}
        series={settlementSeries}
        columns={settlementColumns}
      />
      <Panel
        title="PG 입금 집계"
        note="입금일 기준 · — 항목은 산출값 없음"
        action={
          <SearchSelect
            label="PG사"
            value={pg}
            options={(pgList.data?.items ?? []).map((row) => [row.pg_id, row.pg_name ?? row.pg_id])}
            onChange={setPg}
            query={pgList}
          />
        }
      >
        {pg && <p className="analytics-muted">적용 PG ID · {pg}</p>}
        <Result query={deposits} empty={!rows.length}>
          <Table
            key={pg}
            label="PG 입금 집계"
            rows={rows}
            columns={[
              ["PG ID", (row) => row.pg_id],
              ["입금액", (row) => won(row.deposit_amount), true],
              ["예약액", (row) => won(row.reserved_amount), true],
              ["지급액", (row) => won(row.paid_amount), true],
              ["반환액", (row) => won(row.returned_amount), true],
              ["미정산액", (row) => won(row.unsettled_amount), true],
              ["가용액", (row) => won(row.available_amount), true],
            ]}
          />
        </Result>
      </Panel>
    </>
  );
}

function StatisticsPage({ menu, seed, onNavigate }) {
  const isSettlement = menu === "settlements";
  const hasIndustry = !isSettlement && menu !== "summary";
  const hasMerchant =
    menu === "summary" || menu === "methods" || menu === "time" || menu === "cross";
  const hasGrain = isSettlement || menu === "summary";
  const initial = {
    ...(isSettlement ? settlementPeriod : paymentPeriod),
    industry: "",
    platform_id: "",
    merchant_id: "",
    grain: isSettlement ? "WEEK" : "DAY",
    ...seed,
  };
  const [draft, setDraft] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const dates = { start_date: applied.start_date, end_date: applied.end_date };
  const params = {
    ...dates,
    platform_id: applied.platform_id,
    ...(hasIndustry ? { industry: applied.industry } : {}),
    ...(hasMerchant ? { merchant_id: applied.merchant_id } : {}),
  };
  const update = (key, value) =>
    setDraft({
      ...draft,
      [key]: value,
      ...(key === "platform_id" || key === "industry" ? { merchant_id: "" } : {}),
      ...(key === "industry" ? { platform_id: "" } : {}),
    });
  const scope = [
    params.industry && dimensionLabel("industry", params.industry),
    params.platform_id,
    params.merchant_id,
    hasGrain && grains.find(([key]) => key === applied.grain)?.[1] + " 집계",
  ].filter(Boolean);
  return (
    <>
      <PeriodForm
        draft={draft}
        setDraft={setDraft}
        applied={applied}
        onApply={setApplied}
        source={<Source>정보계 DB 조회</Source>}
        scope={scope}
        presets={isSettlement ? [["12월 정산", settlementPeriod]] : presets}
      >
        <EntityFields
          draft={draft}
          applied={applied}
          update={update}
          industry={hasIndustry}
          merchant={hasMerchant}
        />{" "}
        {hasGrain && (
          <Select
            label="집계 단위"
            value={draft.grain}
            options={grains}
            onChange={(value) => update("grain", value)}
          />
        )}
      </PeriodForm>
      <div className="analytics-stack" key={JSON.stringify([params, applied.grain])}>
        {menu === "summary" && (
          <ReportOverview
            params={params}
            grain={applied.grain}
            onNavigate={(next) =>
              next === "paymentMethods"
                ? onNavigate("methods", { ...applied, method: "payment_method" })
                : onNavigate(next, applied)
            }
          />
        )}
        {menu === "business" && <Business params={params} />}
        {menu === "methods" && <Methods params={params} initialMetric={seed?.method} />}
        {menu === "time" && <TimePatterns params={params} />}
        {menu === "settlements" && <Settlements params={params} grain={applied.grain} />}
        {menu === "cross" && <Cross params={params} />}
      </div>
    </>
  );
}

export default function LiveReport() {
  const [{ menu, seed }, setView] = useState({ menu: "summary", seed: undefined });
  const navigate = (next, nextSeed) => setView({ menu: next, seed: nextSeed });
  return (
    <>
      <nav className="analytics-subnav" aria-label="종합 분석 메뉴">
        {menus.map(([key, title]) => (
          <button
            key={key}
            type="button"
            aria-current={menu === key ? "page" : undefined}
            onClick={() => {
              if (key !== menu) navigate(key);
            }}
          >
            {title}
          </button>
        ))}
      </nav>
      <StatisticsPage key={menu} menu={menu} seed={seed} onNavigate={navigate} />
    </>
  );
}
