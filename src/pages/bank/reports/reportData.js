/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: HTTP 계약 확정 전 종합 분석 화면에 사용할 시연 집계를 생성하고 통계 지표의 의미를 보존합니다.
 */

// statistics.py PAYMENT_DIMENSIONS의 공개 가능한 선택 목록과 순서를 따릅니다.
export const reportDimensions = [
  ["industry", "업종"],
  ["platform_id", "플랫폼"],
  ["merchant_id", "입점사"],
  ["payment_method", "결제수단"],
  ["card_issuer", "카드 발급사"],
  ["card_type", "카드 유형"],
  ["card_owner_type", "카드 소유자 유형"],
  ["installment_months", "할부 개월 수"],
  ["easy_pay_provider", "간편결제 제공사"],
  ["weekday", "요일"],
  ["hour", "시간"],
];

export const reportIndustries = [
  { code: "ACC", name: "숙박", base: 38 },
  { code: "TRV", name: "여행", base: 32 },
  { code: "DLV", name: "배달", base: 43 },
  { code: "PRF", name: "문화·공연", base: 26 },
];

export const reportPlatforms = [
  { code: "DEMO-PL-01", name: "시연 플랫폼 A" },
  { code: "DEMO-PL-02", name: "시연 플랫폼 B" },
];

const DAY = 86400000;
const lastDate = Date.UTC(2026, 10, 30);
const iso = (time) => new Date(time).toISOString().slice(0, 10);
const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] ?? 0), 0);
const fraction = (a, b) => (b ? a / b : null);

// 각 행은 개별 결제가 아닌 시연용 일별 묶음입니다. 실제 DB나 API 응답으로 표시하지 않습니다.
const demoRows = Array.from({ length: 730 }, (_, dayIndex) => {
  const date = iso(lastDate - dayIndex * DAY);
  const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  return reportIndustries.flatMap((industry, industryIndex) =>
    reportPlatforms.flatMap((platform, platformIndex) =>
      [0, 1].map((merchantIndex) => {
        const seed = dayIndex * 13 + industryIndex * 17 + platformIndex * 7 + merchantIndex * 11;
        const count = Math.max(1, industry.base + ((seed * 7) % 19) - Math.floor(dayIndex / 45));
        const amount =
          count * (18000 + industryIndex * 17000 + platformIndex * 3000 + merchantIndex * 1700);
        const canceledCount = seed % 11 === 0 ? Math.max(1, Math.floor(count / 18)) : 0;
        const payment_method = seed % 3 === 0 ? "EASY_PAY" : "CARD";
        return {
          date,
          industry: industry.code,
          platform_id: platform.code,
          merchant_id: `${platform.code}-M${merchantIndex + 1}`,
          payment_method,
          card_issuer: payment_method === "CARD" ? (seed % 4 === 0 ? "WOORI" : "OTHER") : null,
          card_type: payment_method === "CARD" ? (seed % 5 === 0 ? "DEBIT" : "CREDIT") : null,
          card_owner_type:
            payment_method === "CARD" ? (seed % 7 === 0 ? "CORPORATE" : "PERSONAL") : null,
          installment_months: payment_method === "CARD" ? (seed % 6 === 0 ? 3 : 0) : null,
          easy_pay_provider:
            payment_method === "EASY_PAY"
              ? seed % 2
                ? "시연 간편결제 B"
                : "시연 간편결제 A"
              : null,
          weekday,
          hour: 8 + (seed % 14),
          transaction_count: count,
          approved_amount: amount,
          canceled_count: canceledCount,
          canceled_amount: canceledCount ? Math.round((amount * canceledCount) / count) : 0,
        };
      }),
    ),
  );
}).flat();

const keyFor = (date, grain) => {
  if (grain === "month") return `${date.slice(0, 7)}-01`;
  if (grain === "quarter")
    return `${date.slice(0, 4)}-${String(Math.floor((Number(date.slice(5, 7)) - 1) / 3) * 3 + 1).padStart(2, "0")}-01`;
  if (grain === "week") {
    const time = Date.parse(`${date}T00:00:00Z`);
    return iso(time - ((new Date(time).getUTCDay() + 6) % 7) * DAY);
  }
  return date;
};

function group(rows, dimensions) {
  const groups = new Map();
  for (const row of rows) {
    const values = dimensions.map((dimension) => row[dimension] ?? null);
    const key = JSON.stringify(values);
    const current = groups.get(key) ?? {
      values,
      transaction_count: 0,
      approved_amount: 0,
      canceled_count: 0,
      canceled_amount: 0,
    };
    current.transaction_count += row.transaction_count;
    current.approved_amount += row.approved_amount;
    current.canceled_count += row.canceled_count;
    current.canceled_amount += row.canceled_amount;
    groups.set(key, current);
  }
  return [...groups.values()].map((item) => ({
    ...item,
    average_payment_amount: fraction(item.approved_amount, item.transaction_count),
    ...Object.fromEntries(dimensions.map((dimension, index) => [dimension, item.values[index]])),
  }));
}

function overview(rows) {
  const transaction_count = sum(rows, "transaction_count");
  const approved_amount = sum(rows, "approved_amount");
  const canceled_count = sum(rows, "canceled_count");
  return {
    transaction_count,
    approved_amount,
    canceled_count,
    canceled_amount: sum(rows, "canceled_amount"),
    average_payment_amount: fraction(approved_amount, transaction_count),
    cancel_count_rate: fraction(canceled_count, transaction_count),
  };
}

export function displayDimension(dimension, value) {
  if (value === null || value === undefined) return "미확인";
  if (dimension === "industry")
    return reportIndustries.find((item) => item.code === value)?.name ?? value;
  if (dimension === "platform_id")
    return reportPlatforms.find((item) => item.code === value)?.name ?? value;
  if (dimension === "merchant_id") return `시연 입점사 ${value.slice(-2)}`;
  if (dimension === "weekday") return ["월", "화", "수", "목", "금", "토", "일"][value];
  if (dimension === "hour") return `${String(value).padStart(2, "0")}시`;
  if (dimension === "payment_method")
    return value === "CARD" ? "카드" : value === "EASY_PAY" ? "간편결제" : value;
  if (dimension === "card_issuer") return value === "WOORI" ? "우리카드" : "기타 발급사";
  if (dimension === "card_type") return value === "CREDIT" ? "신용" : "체크";
  if (dimension === "card_owner_type") return value === "PERSONAL" ? "개인" : "법인";
  if (dimension === "installment_months") return value === 0 ? "일시불" : `${value}개월`;
  return value;
}

export function getDemoReport(filters) {
  const end = lastDate;
  const start = end - (Number(filters.period) - 1) * DAY;
  const previousStart = start - Number(filters.period) * DAY;
  const matches = (row) =>
    (filters.industry === "all" || row.industry === filters.industry) &&
    (filters.platform === "all" || row.platform_id === filters.platform);
  const currentRows = demoRows.filter((row) => {
    const time = Date.parse(`${row.date}T00:00:00Z`);
    return time >= start && time <= end && matches(row);
  });
  const previousRows = demoRows.filter((row) => {
    const time = Date.parse(`${row.date}T00:00:00Z`);
    return time >= previousStart && time < start && matches(row);
  });
  const current = overview(currentRows);
  const previous = overview(previousRows);
  const growth = previous.approved_amount
    ? (current.approved_amount - previous.approved_amount) / previous.approved_amount
    : null;
  return {
    source: "demo",
    contract: "HTTP 분석 API 미확정",
    empty: currentRows.length === 0,
    period: {
      start: iso(start),
      end: iso(end),
      previousStart: iso(previousStart),
      previousEnd: iso(start - DAY),
    },
    current,
    previous,
    growth,
    series: (grain) => {
      const dated = currentRows.map((row) => ({ ...row, bucket: keyFor(row.date, grain) }));
      return group(dated, ["bucket"])
        .map((row) => ({ ...row, date: row.bucket }))
        .sort((a, b) => a.date.localeCompare(b.date));
    },
    breakdown: (dimensions) =>
      group(currentRows, dimensions).sort((a, b) => b.approved_amount - a.approved_amount),
    previousBreakdown: (dimensions) =>
      group(previousRows, dimensions).sort((a, b) => b.approved_amount - a.approved_amount),
    settlement: null,
    deposit: null,
  };
}

// 추후 실제 HTTP 어댑터는 동일한 화면 모델을 반환해야 합니다. 오류를 demo로 대체하지 않습니다.
export async function loadReport(filters, { signal } = {}) {
  if (signal?.aborted) throw new DOMException("요청 취소", "AbortError");
  return getDemoReport(filters);
}
