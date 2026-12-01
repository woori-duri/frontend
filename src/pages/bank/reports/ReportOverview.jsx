/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 핵심 결제 지표와 구성비, 추이 및 세부 분석 진입점을 한 화면에 표시합니다.
 */
import { useState } from "react";
import {
  Kpis,
  Meta,
  Panel,
  Result,
  Table,
  Timeline,
  count,
  dimensionLabel,
  kst,
  percent,
  useAnalytics,
  won,
} from "./ReportUI.jsx";

const colors = ["#075eae", "#329bd0", "#68b4c5", "#637bd3", "#8197b3", "#b4c7df", "#d1deef"];
const change = (value) =>
  Number.isFinite(value)
    ? `직전 동일 기간 대비 ${value > 0 ? "+" : ""}${percent(value)}`
    : "직전 동일 기간 비교값 없음";

function Mix({ rows, total }) {
  let from = 0;
  const segments = rows.map((row, index) => {
    const start = from;
    from += (row.value / total) * 100;
    return `${colors[index % colors.length]} ${start}% ${from}%`;
  });
  return (
    <div className="analytics-mix">
      <div
        className="analytics-ring"
        role="img"
        aria-label="업종별 총 결제액 비중"
        style={{ background: `conic-gradient(${segments.join(", ")})` }}
      >
        <div>
          <strong>{rows.length}개</strong>
          <small>업종</small>
        </div>
      </div>
      <ul>
        {rows.map((row, index) => (
          <li key={row.label} title={`${row.label} · ${won(row.value)}`}>
            <i style={{ background: colors[index % colors.length] }} />
            <span>{row.label}</span>
            <b>{percent((row.value / total) * 100)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Trend({ payments }) {
  const [mode, setMode] = useState("amount");
  const items = payments.data?.items ?? [];
  const isAmount = mode === "amount";
  const lines = isAmount
    ? [
        ["gross_sales", "총 결제액"],
        ...(items.some((row) => row.net_sales !== row.gross_sales)
          ? [["net_sales", "순결제액", true]]
          : []),
      ]
    : [["transaction_count", "거래 건수"]];
  return (
    <Panel
      className="span-8"
      title="결제 추이"
      note="승인일 기준"
      action={
        <div className="analytics-toggle">
          {[
            ["amount", "결제액"],
            ["count", "거래 건수"],
          ].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
              {label}
            </button>
          ))}
        </div>
      }
    >
      <Result query={payments} empty={!items.length}>
        <Timeline
          rows={items.map((row) => ({ ...row, date: row.period }))}
          series={lines}
          area={isAmount}
          connect={isAmount}
          daySpacing
          unit={isAmount ? "금액(원)" : "거래 건수(건)"}
          format={isAmount ? won : count}
          label="결제 추이"
        />
        <details className="analytics-disclosure">
          <summary>기간별 수치</summary>
          <Table
            label="기간별 결제 수치"
            rows={items}
            columns={[
              ["집계 구간", (row) => row.period],
              ["총 결제액", (row) => won(row.gross_sales), true],
              ["순결제액", (row) => won(row.net_sales), true],
              ["거래 건수", (row) => count(row.transaction_count), true],
              ["평균 승인액", (row) => won(row.average_payment_amount), true],
            ]}
          />
        </details>
      </Result>
    </Panel>
  );
}

export default function ReportOverview({ params, grain, onNavigate }) {
  const summary = useAnalytics("/summary", params);
  const payments = useAnalytics("/payments", { ...params, group_by: grain });
  const settlements = useAnalytics("/settlements", { ...params, group_by: grain });
  const industries = useAnalytics("/industries", params);
  const cards = useAnalytics("/breakdown", { ...params, group_by: ["card_issuer"] });
  const methods = useAnalytics("/payment-methods", params);
  const sales = summary.data?.sales;
  const settlement = summary.data?.settlements;
  const industryRows = (industries.data?.items ?? [])
    .filter((row) => row.gross_sales > 0)
    .sort((a, b) => b.gross_sales - a.gross_sales)
    .map((row) => ({ label: dimensionLabel("industry", row.industry), value: row.gross_sales }));
  const industryTotal = industryRows.reduce((sum, row) => sum + row.value, 0);
  const mix =
    industryRows.length > 6
      ? [
          ...industryRows.slice(0, 5),
          { label: "기타", value: industryRows.slice(5).reduce((sum, row) => sum + row.value, 0) },
        ]
      : industryRows;
  const cardRows = [...(cards.data?.items ?? [])].sort(
    (a, b) => b.transaction_count - a.transaction_count,
  );
  const woori = cardRows.find((row) => row.dimension_values[0].value === "WOORI");
  const easy = methods.data?.items?.find((row) => row.payment_method === "EASY_PAY");
  const open = (id, label) => (
    <button className="analytics-link" type="button" onClick={() => onNavigate(id)}>
      {label} <span aria-hidden="true">↗</span>
    </button>
  );

  return (
    <div className="analytics-dashboard">
      <div className="span-12">
        <Result query={summary}>
          {sales && settlement && (
            <>
              <Kpis
                items={[
                  ["총 결제액", won(sales.gross_sales), "취소 전 승인액", sales.gross_sales],
                  [
                    "순결제액",
                    won(sales.net_sales),
                    change(sales.sales_growth_rate),
                    sales.net_sales,
                  ],
                  [
                    "거래 건수",
                    count(sales.transaction_count),
                    change(sales.transaction_growth_rate),
                  ],
                  [
                    "평균 승인액",
                    won(sales.average_payment_amount),
                    "승인 거래 한 건당",
                    sales.average_payment_amount,
                  ],
                ]}
              />
              {!sales.transaction_count &&
                !settlement.settlement_count &&
                !settlement.paid_amount && (
                  <p className="analytics-muted">선택 기간에 결제와 정산 실적이 없습니다.</p>
                )}
            </>
          )}
        </Result>
      </div>
      <Trend payments={payments} />
      <Panel
        className="span-4"
        title="업종별 결제 구성"
        note="집계 가능한 업종의 총 결제액 기준"
        action={!params.merchant_id && open("business", "업종 실적")}
      >
        <Result query={industries} empty={!mix.length}>
          <Mix rows={mix} total={industryTotal} />
          <p className="analytics-insight">
            <strong>{industryRows[0]?.label}</strong>이 결제액의{" "}
            <strong>{percent((industryRows[0]?.value / industryTotal) * 100)}</strong>를 차지합니다.
          </p>
        </Result>
      </Panel>
      <Panel
        className="span-5"
        title="카드 이용 현황"
        note="거래 건수 기준 상위 카드사"
        action={open("methods", "카드 분석")}
      >
        <Result query={cards} empty={!cardRows.length}>
          <ol className="analytics-rank">
            {cardRows.slice(0, 3).map((row, i) => {
              const key = row.dimension_values[0].value;
              return (
                <li key={key ?? "unknown"}>
                  <span className="analytics-rank-index">{i + 1}</span>
                  <strong>{dimensionLabel("card_issuer", key)}</strong>
                  <span>{count(row.transaction_count)}</span>
                  <b>{percent(row.share_rate)}</b>
                </li>
              );
            })}
          </ol>
          {woori && cardRows.indexOf(woori) > 2 && (
            <p className="analytics-muted">
              우리카드 {count(woori.transaction_count)} · {percent(woori.share_rate)}
            </p>
          )}
        </Result>
      </Panel>
      <Panel
        className="span-3"
        title="결제수단"
        note="거래 건수 비중"
        action={open("paymentMethods", "상세")}
      >
        <Result query={methods} empty={!methods.data?.items?.length}>
          {easy && (
            <p className="analytics-feature-number">
              <strong>{percent(easy.share_rate)}</strong>
              <span>간편결제 비중</span>
            </p>
          )}
          <div className="analytics-micro-metrics">
            {methods.data?.items?.map((row) => (
              <div key={row.payment_method}>
                <span>{dimensionLabel("payment_method", row.payment_method)}</span>
                <b>{count(row.transaction_count)}</b>
              </div>
            ))}
          </div>
        </Result>
      </Panel>
      <Panel
        className="span-4"
        title="취소·정산"
        action={!params.merchant_id && open("settlements", "정산 분석")}
      >
        <Result query={summary}>
          {sales && settlement && (
            <div className="analytics-micro-metrics">
              <div>
                <span>취소액 · {count(sales.cancel_count)}</span>
                <b>{won(sales.cancel_amount)}</b>
              </div>
              <div>
                <span>정산 예정액</span>
                <b>{won(settlement.scheduled_amount)}</b>
              </div>
              <div>
                <span>지급 완료액</span>
                <b>{won(settlement.paid_amount)}</b>
              </div>
            </div>
          )}
        </Result>
        <details className="analytics-disclosure">
          <summary>정산 추이 보기</summary>
          <Result query={settlements} empty={!settlements.data?.items?.length}>
            <Table
              rows={settlements.data?.items ?? []}
              label="기간별 정산"
              columns={[
                ["집계 구간", (row) => row.period],
                ["예정", (row) => won(row.scheduled_amount), true],
                ["지급", (row) => won(row.paid_amount), true],
              ]}
            />
          </Result>
        </details>
      </Panel>
      <div className="span-12">
        <Meta>
          정보계 적재 기준 {kst(summary.data?.data_as_of)} (KST) · 승인 기준 순결제액은 총
          결제액에서 취소액을 차감한 금액입니다. 정산 예정일과 성공 지급일은 각각 집계합니다.
        </Meta>
      </div>
    </div>
  );
}
