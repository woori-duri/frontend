/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 은행 콘솔 및 플랫폼·입점자의 역할별 페이지 영역을 선택합니다.
 */
import BankRoutes from "./routes/BankRoutes.jsx";
import PlatformRoutes from "./routes/PlatformRoutes.jsx";
import MerchantPage from "../pages/merchant/MerchantPage.jsx";

// 역할별 메뉴 화면을 연결합니다. 실제 접근 권한은 서버에서 별도로 검증해야 합니다.
function AppRoutes({ role, bankState, ...props }) {
  switch (role) {
    case "은행 관리자":
      return <BankRoutes state={bankState} legacyState={props} />;
    case "플랫폼 운영자":
      return <PlatformRoutes {...props} />;
    case "입점자":
      return <MerchantPage {...props} />;
    default:
      return null;
  }
}

export default AppRoutes;
