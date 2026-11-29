/**
 * 담당자: 김다윤
 * 날짜: 2026-11-29
 * 기능: 시연 초안에 사용할 업종과 문장에 명시된 플랫폼 거래 확정 기준을 찾습니다.
 */

import { industries } from "../constants/industries.js";

const industryTerms = {
  ACCOMMODATION: /숙박|숙소|호텔|펜션|체크아웃/,
  TRAVEL: /여행|관광/,
  PHARMA: /의약품|약국|제약/,
  AIR: /항공|비행기|탑승권/,
  CULTURE: /문화|공연|전시|콘서트/,
  DELIVERY: /배달|배송/,
};

/**
 * 담당자: 김다윤
 * 날짜: 2026-11-29
 * 기능: 직접 명시한 업종을 우선 확인하고 사용자가 적은 확정 이벤트만 추출합니다.
 */
export function readIndustryDraftDescription(description) {
  const declaredIndustry = description.match(/^\s*업종\s*[:：]\s*([^\s.,]+)/m)?.[1];
  const industryText = declaredIndustry || description;
  const exact = industries.find((industry) => industry.industry_name === industryText.trim());
  const matches = exact
    ? [exact]
    : industries.filter((industry) => industryTerms[industry.industry_code]?.test(industryText));

  const explicitEvent = description.match(
    /(?:플랫폼\s*)?거래\s*(?:완료|확정)\s*기준\s*[:：]\s*([^\n.!?]+)/,
  )?.[1];
  const describedEvent = description.match(
    /(?:^|[\n.!?,])\s*([^\n.!?,]+?)\s+(?:후|시)\s+거래(?:를)?\s*(?:확정|완료)(?:합니다|돼요|됩니다|해요|한다)?(?=[ \t]*(?:$|[\n.!?]))/,
  )?.[1];
  return { matches, platformEvent: (explicitEvent || describedEvent || "").trim() };
}
