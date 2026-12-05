/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 플랫폼 운영자 메뉴의 대시보드를 로그인한 플랫폼의 실데이터 대시보드로 연결합니다(나머지 메뉴는 기존 화면).
 */
import PlatformLiveDashboard from "../../pages/platform/PlatformLiveDashboard.jsx";
import Transactions from "../../pages/platform/Transactions.jsx";
import Merchants from "../../pages/platform/Merchants.jsx";
import Statements from "../../pages/platform/Statements.jsx";
import Inquiries from "../../pages/platform/Inquiries.jsx";
import Trial from "../../pages/platform/Trial.jsx";

const platformPages = {
  대시보드: PlatformLiveDashboard,
  거래·정산: Transactions,
  "입점사 관리": Merchants,
  "정산 명세": Statements,
  "문의·보완 요청": Inquiries,
  "도입 전 체험": Trial,
};

function PlatformRoutes({ page, ...props }) {
  const Page = platformPages[page];
  return Page ? <Page {...props} /> : null;
}

export default PlatformRoutes;
