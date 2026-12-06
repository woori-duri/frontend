/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 플랫폼 운영자 메뉴의 대시보드·거래·정산·입점사 관리·정산 명세·문의·보완 요청을 로그인한 플랫폼의 실데이터 화면으로 연결합니다(도입 전 체험은 기존 화면).
 */
import PlatformLiveDashboard from "../../pages/platform/PlatformLiveDashboard.jsx";
import PlatformTransactions from "../../pages/platform/PlatformTransactions.jsx";
import PlatformMerchants from "../../pages/platform/PlatformMerchants.jsx";
import PlatformStatements from "../../pages/platform/PlatformStatements.jsx";
import PlatformInquiries from "../../pages/platform/PlatformInquiries.jsx";
import Trial from "../../pages/platform/Trial.jsx";

const platformPages = {
  대시보드: PlatformLiveDashboard,
  거래·정산: PlatformTransactions,
  "입점사 관리": PlatformMerchants,
  "정산 명세": PlatformStatements,
  "문의·보완 요청": PlatformInquiries,
  "도입 전 체험": Trial,
};

function PlatformRoutes({ page, ...props }) {
  const Page = platformPages[page];
  return Page ? <Page {...props} /> : null;
}

export default PlatformRoutes;
