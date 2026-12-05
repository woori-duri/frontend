/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 은행 콘솔 및 플랫폼·입점자의 역할별 페이지 영역을 선택합니다.
 */
import BankRoutes from "./routes/BankRoutes.jsx";
import PlatformRoutes from "./routes/PlatformRoutes.jsx";
import MerchantPage from "../pages/merchant/MerchantPage.jsx";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 입점자의 "내 정산 대시보드" 메뉴를 로그인한 입점사의 실데이터 대시보드로 연결합니다(나머지 메뉴는 기존 화면).
 */
import MerchantLiveDashboard from "../pages/merchant/MerchantLiveDashboard.jsx";

// 역할별 메뉴 화면을 연결합니다. 실제 접근 권한은 서버에서 별도로 검증해야 합니다.
function AppRoutes({ role, bankState, ...props }) {
  switch (role) {
    case "은행 관리자":
      return <BankRoutes state={bankState} legacyState={props} />;
    case "플랫폼 운영자":
      return <PlatformRoutes {...props} />;
    case "입점자":
      return props.page === "내 정산 대시보드" ? <MerchantLiveDashboard {...props} /> : <MerchantPage {...props} />;
    default:
      return null;
  }
}

export default AppRoutes;
