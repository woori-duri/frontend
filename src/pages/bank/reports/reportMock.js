/**
 * 담당자: 최윤하
 * 날짜: 2026-11-26
 * 기능: 리포트 전용 시연 데이터를 필터별 집계 화면 모델로 변환합니다.
 */
import { reportIndustries, reportPlatforms } from "./reportData.js";

export const reportOptions = {
  periods: [
    ["7", "최근 7일"],
    ["30", "최근 30일"],
    ["90", "최근 3개월"],
    ["365", "최근 1년"],
  ],
  platforms: [["all", "전체 플랫폼"], ...reportPlatforms.map((item) => [item.code, item.name])],
};

const industrySeed = {
  ACC: {
    amount: 916000000,
    count: 35600,
    growth: 18.2,
    color: "#2357db",
  },
  TRV: { amount: 516000000, count: 22100, growth: 12.4, color: "#54bdba" },
  DLV: { amount: 716000000, count: 41020, growth: 5.3, color: "#438cff" },
  PRF: { amount: 430000000, count: 17000, growth: 9.6, color: "#8e75ee" },
};
const platformShares = { "DEMO-PL-01": 0.55, "DEMO-PL-02": 0.45 };
const periodMultipliers = { 7: 0.25, 30: 1, 90: 2.92, 365: 11.7 };
const trendPattern = [0.62, 0.72, 0.81, 0.77, 0.91, 0.87, 1.04, 0.98, 1.1, 1.06, 1.16, 1.27];

export const mockSegments = [
  {
    id: "frequent",
    name: "고빈도 생활 소비",
    share: 31,
    frequency: 12.4,
    average: 28000,
    focus: "배달·문화",
    x: 82,
    y: 31,
    color: "#285fe4",
  },
  {
    id: "travel",
    name: "여행·숙박 집중",
    share: 24,
    frequency: 4.8,
    average: 146000,
    focus: "숙박·여행·항공",
    x: 40,
    y: 82,
    color: "#61b8c0",
  },
  {
    id: "culture",
    name: "문화 여가 소비",
    share: 27,
    frequency: 6.1,
    average: 73000,
    focus: "문화·공연·숙박",
    x: 58,
    y: 55,
    color: "#8f7be6",
  },
  {
    id: "balanced",
    name: "균형 소비",
    share: 18,
    frequency: 7.2,
    average: 54000,
    focus: "다양한 업종",
    x: 68,
    y: 43,
    color: "#9cb8f2",
  },
];

export const mockAnomalies = [
  {
    id: "A-101",
    date: "11/24",
    industry: "여행",
    region: "제주",
    platform: "DEMO-PL-02",
    type: "취소 건수 급증",
    score: 88,
    level: "높음",
    detail: "시연용 기준 범위보다 결제 취소 건수가 높게 표시된 사례입니다.",
  },
  {
    id: "A-102",
    date: "11/21",
    industry: "숙박",
    region: "서울",
    platform: "DEMO-PL-01",
    type: "결제액 급증",
    score: 74,
    level: "주의",
    detail: "동일 조건의 이전 구간 대비 결제액 변화가 큰 사례입니다.",
  },
  {
    id: "A-103",
    date: "11/18",
    industry: "배달",
    region: "부산",
    platform: "DEMO-PL-02",
    type: "거래량 급감",
    score: 69,
    level: "주의",
    detail: "시간대별 평소 거래량과 차이가 큰 사례입니다.",
  },
  {
    id: "A-104",
    date: "11/13",
    industry: "문화·공연",
    region: "제주",
    platform: "DEMO-PL-01",
    type: "결제금액 이탈",
    score: 62,
    level: "관찰",
    detail: "일반적인 결제금액 분포에서 벗어난 사례입니다.",
  },
];

export const mockExternalSources = [
  {
    title: "관광 수요와 숙박 결제",
    source: "공공 관광 통계 예시",
    date: "2026년 10월",
    insight: "관광객 지표와 숙박 결제액을 함께 비교하는 화면 예시",
    internal: [34, 40, 42, 49, 53, 61],
    external: [30, 36, 39, 47, 51, 58],
    color: "#2d65e5",
  },
  {
    title: "기온 변화와 배달 거래",
    source: "공공 기상 관측 예시",
    date: "2026년 10월",
    insight: "기온과 배달 거래량의 관계를 탐색하는 화면 예시",
    internal: [52, 48, 56, 63, 59, 72],
    external: [70, 64, 61, 50, 46, 38],
    color: "#55bdb4",
  },
  {
    title: "유동인구와 지역 소비",
    source: "지역 상권 통계 예시",
    date: "2026년 10월",
    insight: "유동인구와 결제액을 같은 지역 기준으로 비교하는 화면 예시",
    internal: [29, 38, 44, 41, 55, 63],
    external: [32, 37, 42, 46, 50, 60],
    color: "#9275e8",
  },
];

const round = (value) => Math.round(value);

/**
 * 담당자: 최윤하
 * 날짜: 2026-11-26
 * 기능: 선택된 기간·업종·플랫폼에 맞춰 시연용 결제 지표와 차트 데이터를 집계합니다.
 */
export function getReportSnapshot(filters) {
  const periodFactor = periodMultipliers[filters.period] ?? 1;
  const rows = reportIndustries
    .flatMap((industry) => {
      const seed = industrySeed[industry.code];
      if (!seed) return [];
      return Object.entries(platformShares).map(([platform, platformShare]) => ({
        industryId: industry.code,
        industry: industry.name,
        platform,
        amount: round(seed.amount * platformShare * periodFactor),
        count: round(seed.count * platformShare * periodFactor),
        growth: seed.growth,
        color: seed.color,
      }));
    })
    .filter(
      (row) =>
        (filters.industry === "all" || row.industryId === filters.industry) &&
        (filters.platform === "all" || row.platform === filters.platform),
    );
  const amount = rows.reduce((sum, row) => sum + row.amount, 0);
  const count = rows.reduce((sum, row) => sum + row.count, 0);
  const weightedGrowth = amount
    ? rows.reduce((sum, row) => sum + row.amount * row.growth, 0) / amount
    : 0;
  const byIndustry = reportIndustries
    .map((industry) => {
      const group = rows.filter((row) => row.industryId === industry.code);
      const groupAmount = group.reduce((sum, row) => sum + row.amount, 0);
      const groupCount = group.reduce((sum, row) => sum + row.count, 0);
      return {
        id: industry.code,
        name: industry.name,
        amount: groupAmount,
        count: groupCount,
        share: amount ? (groupAmount / amount) * 100 : 0,
        growth: industrySeed[industry.code]?.growth ?? 0,
        color: industrySeed[industry.code]?.color ?? "#8ea7cc",
      };
    })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const byPlatform = reportOptions.platforms
    .slice(1)
    .map(([key]) => {
      const platformRows = rows.filter((row) => row.platform === key);
      return {
        name: key,
        amount: platformRows.reduce((sum, row) => sum + row.amount, 0),
        count: platformRows.reduce((sum, row) => sum + row.count, 0),
      };
    })
    .filter((item) => item.amount > 0);
  const trend = trendPattern.map((factor, index) => ({
    label: `${index + 1}`,
    amount: round((amount / 12) * factor),
    count: round((count / 12) * factor * (0.94 + index * 0.01)),
  }));
  const anomalies = mockAnomalies.filter(
    (item) =>
      (filters.industry === "all" ||
        reportIndustries.some(
          (industry) => industry.code === filters.industry && industry.name === item.industry,
        )) &&
      (filters.platform === "all" || item.platform === filters.platform),
  );
  return {
    empty: rows.length === 0,
    amount,
    count,
    average: count ? round(amount / count) : 0,
    growth: weightedGrowth,
    byIndustry,
    byPlatform,
    trend,
    anomalies,
    segments: mockSegments,
    externalSources: mockExternalSources,
  };
}
