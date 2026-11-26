/**
 * 담당자: 최윤하
 * 날짜: 2026-11-26
 * 기능: 리포트 전용 시연 데이터를 필터별 집계 화면 모델로 변환합니다.
 */
import { industries } from "../../../constants/industries.js";

export const reportOptions = {
  periods: [
    ["7", "최근 7일"],
    ["30", "최근 30일"],
    ["90", "최근 3개월"],
    ["365", "최근 1년"],
  ],
  regions: [
    ["all", "전체 지역"],
    ["서울", "서울"],
    ["부산", "부산"],
    ["제주", "제주"],
  ],
  platforms: [
    ["all", "전체 플랫폼"],
    ["우리마켓", "우리마켓"],
    ["두리페이", "두리페이"],
    ["파트너허브", "파트너허브"],
  ],
};

const industrySeed = {
  PHARMA: { amount: 172000000, count: 7800, growth: 4.2, refundRate: 1.1, color: "#9aaff1" },
  AIR: { amount: 114000000, count: 4900, growth: 7.8, refundRate: 3.1, color: "#89b9ff" },
  ACCOMMODATION: {
    amount: 916000000,
    count: 35600,
    growth: 18.2,
    refundRate: 2.3,
    color: "#2357db",
  },
  TRAVEL: { amount: 516000000, count: 22100, growth: 12.4, refundRate: 3.9, color: "#54bdba" },
  DELIVERY: { amount: 716000000, count: 41020, growth: 5.3, refundRate: 2.8, color: "#438cff" },
  CULTURE: { amount: 430000000, count: 17000, growth: 9.6, refundRate: 1.7, color: "#8e75ee" },
};
const regionShares = { 서울: 0.49, 부산: 0.29, 제주: 0.22 };
const platformShares = { 우리마켓: 0.45, 두리페이: 0.33, 파트너허브: 0.22 };
const periodMultipliers = { 7: 0.25, 30: 1, 90: 2.92, 365: 11.7 };
const trendPattern = [0.62, 0.72, 0.81, 0.77, 0.91, 0.87, 1.04, 0.98, 1.1, 1.06, 1.16, 1.27];

export const mockSegments = [
  {
    id: "frequent",
    name: "고빈도 생활 소비",
    share: 31,
    frequency: 12.4,
    average: 28000,
    focus: "배달·의약품",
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
    platform: "파트너허브",
    type: "환불률 급증",
    score: 88,
    level: "높음",
    detail: "시연용 기준 범위보다 환불 비율이 높게 표시된 사례입니다.",
  },
  {
    id: "A-102",
    date: "11/21",
    industry: "숙박",
    region: "서울",
    platform: "우리마켓",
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
    platform: "두리페이",
    type: "거래량 급감",
    score: 69,
    level: "주의",
    detail: "시간대별 평소 거래량과 차이가 큰 사례입니다.",
  },
  {
    id: "A-104",
    date: "11/13",
    industry: "항공",
    region: "제주",
    platform: "우리마켓",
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
 * 기능: 선택된 기간·업종·지역·플랫폼에 맞춰 시연용 결제 지표와 차트 데이터를 집계합니다.
 */
export function getReportSnapshot(filters) {
  const periodFactor = periodMultipliers[filters.period] ?? 1;
  const rows = industries
    .flatMap((industry) => {
      const seed = industrySeed[industry.industry_code];
      if (!seed) return [];
      return Object.entries(regionShares).flatMap(([region, regionShare]) =>
        Object.entries(platformShares).map(([platform, platformShare]) => ({
          industryId: String(industry.industry_id),
          industry: industry.industry_name,
          region,
          platform,
          amount: round(seed.amount * regionShare * platformShare * periodFactor),
          count: round(seed.count * regionShare * platformShare * periodFactor),
          refundRate: seed.refundRate,
          growth: seed.growth,
          color: seed.color,
        })),
      );
    })
    .filter(
      (row) =>
        (filters.industry === "all" || row.industryId === filters.industry) &&
        (filters.region === "all" || row.region === filters.region) &&
        (filters.platform === "all" || row.platform === filters.platform),
    );
  const amount = rows.reduce((sum, row) => sum + row.amount, 0);
  const count = rows.reduce((sum, row) => sum + row.count, 0);
  const refundCount = rows.reduce((sum, row) => sum + round((row.count * row.refundRate) / 100), 0);
  const weightedGrowth = amount
    ? rows.reduce((sum, row) => sum + row.amount * row.growth, 0) / amount
    : 0;
  const byIndustry = industries
    .map((industry) => {
      const group = rows.filter((row) => row.industryId === String(industry.industry_id));
      const groupAmount = group.reduce((sum, row) => sum + row.amount, 0);
      const groupCount = group.reduce((sum, row) => sum + row.count, 0);
      return {
        id: String(industry.industry_id),
        name: industry.industry_name,
        amount: groupAmount,
        count: groupCount,
        share: amount ? (groupAmount / amount) * 100 : 0,
        growth: industrySeed[industry.industry_code]?.growth ?? 0,
        color: industrySeed[industry.industry_code]?.color ?? "#8ea7cc",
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
  const byRegion = reportOptions.regions
    .slice(1)
    .map(([key]) => ({
      name: key,
      amount: rows.filter((row) => row.region === key).reduce((sum, row) => sum + row.amount, 0),
    }))
    .filter((item) => item.amount > 0);
  const trend = trendPattern.map((factor, index) => ({
    label: `${index + 1}`,
    amount: round((amount / 12) * factor),
    count: round((count / 12) * factor * (0.94 + index * 0.01)),
  }));
  const anomalies = mockAnomalies.filter(
    (item) =>
      (filters.industry === "all" ||
        industries.some(
          (industry) =>
            String(industry.industry_id) === filters.industry &&
            industry.industry_name === item.industry,
        )) &&
      (filters.region === "all" || item.region === filters.region) &&
      (filters.platform === "all" || item.platform === filters.platform),
  );
  return {
    empty: rows.length === 0,
    amount,
    count,
    average: count ? round(amount / count) : 0,
    growth: weightedGrowth,
    refundCount,
    refundRate: count ? (refundCount / count) * 100 : 0,
    settlementAmount: round(amount * 0.906),
    settlementPending: round(amount * 0.011),
    byIndustry,
    byPlatform,
    byRegion,
    trend,
    anomalies,
    segments: mockSegments,
    externalSources: mockExternalSources,
  };
}
