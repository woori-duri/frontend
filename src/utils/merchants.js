/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본 플랫폼 후보의 입점사를 제공하고 미등록 업종은 기존 시연 샘플을 생성합니다.
 */
import { industries } from "../constants/industries.js";
import { platformCandidates } from "../data/platformCandidates.js";
import { merchantToView } from "./importedData.js";

/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 업종과 플랫폼명이 일치하는 원본 입점사를 기존 표시 형식으로 반환합니다.
 */
function createMerchantSamples(industry, cycle, rate, platformName = "") {
  const industryId = industries.find((item) => item.industry_name === industry)?.industry_id;
  const candidate = platformName
    ? platformCandidates.find(
        (item) => item.platform_name === platformName && item.industry_id === industryId,
      )
    : platformCandidates.find((item) => item.industry_id === industryId);
  if (candidate) {
    return candidate.merchants.map((merchant) =>
      merchantToView({ ...merchant, status: "ACTIVE" }, null, cycle, rate),
    );
  }
  const names =
    industry === "의약품"
      ? ["한강약국", "봄날메디컬", "새봄약국"]
      : industry === "여행/항공"
        ? ["한강투어", "봄날여행", "새봄항공"]
        : ["한강분식", "봄날식당", "새봄카페"];
  return names.map((name, index) => ({
    id: `${industry}-${index + 1}`,
    name,
    businessNumber: ["***-**-1201", "***-**-2489", "***-**-9173"][index],
    region: ["서울 영등포", "서울 마포", "경기 고양"][index],
    account: ["1002-***-3842", "1002-***-7914", "1002-***-6620"][index],
    cycle,
    rate,
    status: "정상",
  }));
}

export { createMerchantSamples };
