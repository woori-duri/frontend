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
 * 기능: 입점자의 내 정산 대시보드·정산 예정·내역·정산 명세서·지급 계좌·문의·이의제기 메뉴를 로그인한 입점사의 실데이터 화면으로 연결합니다.
 */
import MerchantLiveDashboard from "../pages/merchant/MerchantLiveDashboard.jsx";
import MerchantSettlements from "../pages/merchant/MerchantSettlements.jsx";
import MerchantStatements from "../pages/merchant/MerchantStatements.jsx";
import MerchantAccount from "../pages/merchant/MerchantAccount.jsx";
import MerchantInquiries from "../pages/merchant/MerchantInquiries.jsx";

const merchantLivePages = {
  "내 정산 대시보드": MerchantLiveDashboard,
  "정산 예정·내역": MerchantSettlements,
  "정산 명세서": MerchantStatements,
  "지급 계좌": MerchantAccount,
  "문의·이의제기": MerchantInquiries,
};

// 역할별 메뉴 화면을 연결합니다. 실제 접근 권한은 서버에서 별도로 검증해야 합니다.
function AppRoutes({ role, bankState, ...props }) {
  switch (role) {
    case "은행 관리자":
      return <BankRoutes state={bankState} legacyState={props} />;
    case "플랫폼 운영자":
      return <PlatformRoutes {...props} />;
    case "입점자": {
      const LivePage = merchantLivePages[props.page];
      return LivePage ? <LivePage {...props} /> : <MerchantPage {...props} />;
    }
    default:
      return null;
  }
}

export default AppRoutes;
