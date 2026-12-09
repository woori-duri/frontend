/**
 * 담당자: 최윤하
 * 날짜: 2026-12-10
 * 기능: 카드사 비중을 업종과 집계 기준에 따라 도넛 차트로 표시하고 카드 이용 상세 통계를 제공합니다.
 */
import { useState } from "react";
import EChart from "../../../../components/charts/EChart.jsx";
import { chartBase, chartColors } from "../../../../components/charts/chartTheme.js";
import { reportLabel } from "../../../../utils/reportLabels.js";

const dimensions = {
  card_issuer: "카드사",
  card_acquirer: "매입사",
  card_type: "카드 유형",
  card_owner_type: "개인·법인",
  installment_type: "일시불·할부",
  installment_months: "할부 개월",
  is_interest_free: "무이자 여부",
  interest_payer: "할부 이자 부담 주체",
  use_card_point: "카드 포인트 사용",
};

const cardLabels = {
  WOORI: "우리카드",
  SHINHAN: "신한카드",
  KB: "KB국민카드",
  SAMSUNG: "삼성카드",
  HYUNDAI: "현대카드",
  LOTTE: "롯데카드",
  HANA: "하나카드",
  NH: "NH농협카드",
  BC: "BC카드",
  CREDIT: "신용카드",
  DEBIT: "체크카드",
  PERSONAL: "개인",
  CORPORATE: "법인",
  LUMP_SUM: "일시불",
  INSTALLMENT: "할부",
  UNKNOWN: "미분류",
};

function cardLabel(value, dimension) {
  if (value === "True" || value === "False") {
    if (dimension === "is_interest_free") return value === "True" ? "무이자" : "유이자";
    return value === "True" ? "사용" : "미사용";
  }
  if (dimension === "installment_months" && value !== "UNKNOWN") return `${value}개월`;
  return cardLabels[value] ?? value;
}

const issuerPalette = [...chartColors, "#4265B4", "#82634A"];
const issuerColors = new Map(
  ["WOORI", "SHINHAN", "KB", "SAMSUNG", "HYUNDAI", "LOTTE", "HANA", "NH", "BC"].map(
    (issuer, index) => [issuer, issuerPalette[index]],
  ),
);

function issuerSegments(issuers, metric, format) {
  const amount = metric === "payment_amount";
  const shareKey = amount ? "amount_share" : "count_share";
  const formatValue = amount ? format.won : (value) => `${format.count(value)}건`;
  return issuers
    .filter((row) => row[shareKey] > 0)
    .sort((left, right) => right[shareKey] - left[shareKey])
    .map((row, index) => ({
      name: cardLabel(row.value, "card_issuer"),
      value: row[shareKey],
      detail: formatValue(row[metric]),
      itemStyle: { color: issuerColors.get(row.value) ?? "#64748B" },
      label: { show: index < 5 },
      labelLine: { show: index < 5 },
    }));
}

function CardIssuerDonut({ scopeLabel, metricLabel, segments, format, compact = false }) {
  return (
    <EChart
      label={`${scopeLabel} 카드사별 ${metricLabel} 비중`}
      height={compact ? 220 : 320}
      option={{
        ...chartBase,
        legend: { show: false },
        tooltip: {
          ...chartBase.tooltip,
          trigger: "item",
          formatter: ({ name, value, data }) =>
            `${name}\n${data.detail} · ${format.ratio(value / 100)}`,
        },
        series: [
          {
            type: "pie",
            center: ["50%", "50%"],
            radius: compact ? ["35%", "60%"] : ["34%", "62%"],
            avoidLabelOverlap: true,
            label: {
              show: true,
              position: "outside",
              alignTo: "none",
              bleedMargin: 4,
              distanceToLabelLine: 3,
              color: "#172033",
              fontSize: compact ? 12 : 13,
              fontWeight: 700,
              formatter: "{b}",
            },
            labelLine: { show: true, length: 7, length2: 5 },
            labelLayout: { hideOverlap: true },
            itemStyle: { borderColor: "#fff", borderWidth: 2 },
            data: segments,
          },
        ],
      }}
    />
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-10
 * 기능: 선택한 업종 내 카드사별 비중을 건수 또는 결제액 기준으로 보여줍니다.
 */
function CardIssuerDistribution({ overall, industries, Section, format }) {
  const [industryKey, setIndustryKey] = useState("");
  const [metric, setMetric] = useState("transaction_count");
  const selected = industries.find(({ industry }) => JSON.stringify(industry) === industryKey);
  const scopeLabel = selected ? (reportLabel(selected.industry) ?? "미분류 업종") : "전체";
  const amount = metric === "payment_amount";
  const segments = issuerSegments(selected?.issuers ?? overall, metric, format);
  const metricLabel = amount ? "결제액" : "거래 건수";

  return (
    <>
      <Section title="카드사별 이용 비중">
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <select
            aria-label="카드사 비중 조회 업종"
            value={selected ? industryKey : ""}
            onChange={(event) => setIndustryKey(event.target.value)}
          >
            <option value="">전체 조회 범위</option>
            {industries.map(({ industry }) => (
              <option key={JSON.stringify(industry)} value={JSON.stringify(industry)}>
                {reportLabel(industry) ?? "미분류 업종"}
              </option>
            ))}
          </select>
          <select
            aria-label="카드사 비중 집계 기준"
            value={metric}
            onChange={(event) => setMetric(event.target.value)}
          >
            <option value="transaction_count">거래 건수 기준</option>
            <option value="payment_amount">결제액 기준</option>
          </select>
        </div>
        {segments.length ? (
          <div className="grid items-center gap-x-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <CardIssuerDonut
              scopeLabel={scopeLabel}
              metricLabel={metricLabel}
              segments={segments}
              format={format}
            />
            <ul aria-label={`${scopeLabel} 카드사별 비중 목록`} className="m-0 list-none p-0">
              {segments.map(({ name, value, detail, itemStyle }) => (
                <li
                  key={name}
                  className="grid items-center gap-3 border-b border-slate-100 py-1.5 tabular-nums"
                  style={{ gridTemplateColumns: "minmax(0, 1fr) auto minmax(4ch, max-content)" }}
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: itemStyle.color }}
                    />
                    {name}
                  </span>
                  <span className="whitespace-nowrap text-right text-slate-600">{detail}</span>
                  <strong className="whitespace-nowrap text-right">
                    {format.ratio(value / 100)}
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p>선택한 업종에 카드 거래가 없습니다.</p>
        )}
        <p className="report-meta">
          현재 조회 범위의 카드 결제 기준이며 카드 기반 간편결제도 포함합니다.
        </p>
      </Section>
      {industries.length > 0 && (
        <Section title="업종별 카드사 비중 비교">
          <p className="report-meta">각 업종의 카드 결제 {metricLabel} 기준</p>
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))" }}
          >
            {industries.map(({ industry, issuers }) => {
              const label = reportLabel(industry) ?? "미분류 업종";
              const industrySegments = issuerSegments(issuers, metric, format);
              return (
                <figure
                  key={JSON.stringify(industry)}
                  className="relative m-0 flex min-w-0 flex-col items-center justify-center rounded-lg border border-slate-200 px-2 py-6 text-center"
                >
                  <figcaption className="absolute inset-x-2 top-3 truncate font-bold">
                    {label}
                  </figcaption>
                  <CardIssuerDonut
                    scopeLabel={label}
                    metricLabel={metricLabel}
                    segments={industrySegments}
                    format={format}
                    compact
                  />
                </figure>
              );
            })}
          </div>
        </Section>
      )}
    </>
  );
}

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-10
 * 기능: 거래 건수가 같은 카드사를 공동 1위로 표시하고 미분류 거래는 비중의 분모에 포함합니다.
 */
function IndustryCardLeaders({ industries, woori, Table, format: { count, ratio } }) {
  const wooriByIndustry = new Map(woori.map((row) => [row.industry, row]));
  const rows = industries.map(({ industry, issuers }) => {
    const known = issuers.filter(({ value }) => value !== "UNKNOWN");
    const maxCount = Math.max(0, ...known.map(({ transaction_count }) => transaction_count));
    const leaders = known.filter(({ transaction_count }) => transaction_count === maxCount);
    const wooriStats = wooriByIndustry.get(industry);
    return {
      key: industry,
      cells: [
        reportLabel(industry) ?? "미분류",
        leaders.map(({ value }) => cardLabel(value, "card_issuer")).join(", ") || "미분류",
        leaders.length ? count(maxCount) : "—",
        leaders.length ? ratio(leaders[0].count_share / 100) : "—",
        wooriStats ? ratio(wooriStats.woori_count_share / 100) : "—",
        wooriStats ? ratio(wooriStats.woori_amount_share / 100) : "—",
      ],
    };
  });
  return (
    <>
      <p className="report-meta">업종 내 카드 결제 건수 기준이며, 동률이면 공동 1위입니다.</p>
      <Table
        columns={[
          "업종",
          "최다 이용 카드사",
          "1위 카드사별 건수",
          "1위 카드사별 비중",
          "우리카드 건수 비중",
          "우리카드 금액 비중",
        ]}
        numericColumns={[2, 3, 4, 5]}
        rows={rows}
      />
    </>
  );
}

export default function CardUsageStatistics({ result, Section, Table, format }) {
  const [dimension, setDimension] = useState("card_issuer");
  const { count, ratio, won } = format;
  if (result?.status !== "READY" || !result.data) {
    const message = !result
      ? "현재 연결된 리포트 API 응답에 카드 이용 통계가 없습니다."
      : result.status === "NO_DATA"
        ? "조회 기간에 카드 이용 내역이 없습니다."
        : result.reason === "ROW_LIMIT"
          ? "카드 이용 통계의 조회 한도를 넘었습니다. 기간을 줄여 다시 조회해 주세요."
          : result.reason === "INVALID_TRANSACTION_DATA"
            ? "카드 거래 데이터 형식에 문제가 있어 통계를 집계하지 못했습니다."
            : "카드 이용 통계를 불러올 수 없습니다.";
    return (
      <Section title="카드 이용 통계">
        <p>{message}</p>
      </Section>
    );
  }

  const {
    dimensions: breakdowns,
    issuers_by_industry: industries,
    woori_by_industry: woori,
  } = result.data;
  const rows = [...(breakdowns[dimension] ?? [])].sort(
    (left, right) => right.transaction_count - left.transaction_count,
  );

  return (
    <>
      <CardIssuerDistribution
        overall={breakdowns.card_issuer ?? []}
        industries={industries ?? []}
        Section={Section}
        format={format}
      />
      <Section
        title="카드 이용 통계"
        action={
          <select
            aria-label="카드 이용 통계 기준"
            value={dimension}
            onChange={(event) => setDimension(event.target.value)}
          >
            {Object.entries(dimensions).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
        }
      >
        <p className="report-meta">
          선택한 조회 조건의 카드 결제 기준입니다. 카드로 결제한 간편결제도 포함됩니다.
          {["installment_months", "is_interest_free", "interest_payer"].includes(dimension) &&
            " 이 항목은 할부 거래만 집계합니다."}
        </p>
        {rows.length ? (
          <Table
            key={dimension}
            columns={[dimensions[dimension], "거래건수", "거래 비중", "카드 결제액", "금액 비중"]}
            numericColumns={[1, 2, 3, 4]}
            rows={rows.map((row) => ({
              key: row.value,
              cells: [
                cardLabel(row.value, dimension),
                count(row.transaction_count),
                <span className="report-share">
                  <span
                    className="report-share-track"
                    aria-hidden="true"
                    style={{ "--share": `${row.count_share}%` }}
                  />
                  {ratio(row.count_share / 100)}
                </span>,
                won(row.payment_amount),
                ratio(row.amount_share / 100),
              ],
            }))}
          />
        ) : (
          <p>선택한 기준에 해당하는 카드 거래가 없습니다.</p>
        )}
      </Section>
      {!!industries?.length && (
        <Section title="업종별 최다 이용 카드사">
          <IndustryCardLeaders
            industries={industries}
            woori={woori}
            Table={Table}
            format={format}
          />
        </Section>
      )}
    </>
  );
}
