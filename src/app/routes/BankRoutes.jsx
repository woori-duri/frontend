/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 모의 자금관리 화면의 제목 아래 설명을 생략합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 정산 운영이 시뮬레이션 안내를 포함한 자체 공통 제목을 표시하도록 연결합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 은행 리포트 본문과 로그인 사용자별 금융 분석 화면을 연결합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 은행 화면의 직접 접근 권한을 확인하고 기존 메뉴와 업무 페이지를 연결합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 정산 운영·모의 자금관리·대시보드가 실제 데이터를 쓰게 되어 가짜 샘플 시나리오 칸을 뺐고, 대시보드는 역할별 실데이터 화면으로 연결합니다.
 */
import Templates from "../../pages/bank/Templates.jsx";
import Platforms from "../../pages/bank/Platforms.jsx";
import Approvals from "../../pages/bank/Approvals.jsx";
import BankMerchants from "../../pages/bank/BankMerchants.jsx";
import BankRoleDashboard from "../../pages/bank/components/dashboard/BankRoleDashboard.jsx";
import Operations from "../../pages/bank/Operations.jsx";
import Funds from "../../pages/bank/Funds.jsx";
import Reports from "../../pages/bank/Reports.jsx";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 메뉴별 역할 권한을 확인하고, 권한이 없으면 이 화면을 열 수 있는 담당자를 안내합니다.
 */
import { bankConsoleMenus } from "../../constants/bankNavigation.js";
import { bankPageOwners, canAccessBankPage } from "../../utils/bankPermissions.js";
import { Head, Panel } from "../../components/ui/BankControls.jsx";

export default function BankRoutes({ state, legacyState }) {
  const navigate = (label) =>
    state.go(
      {
        대시보드: "dashboard",
        심사·승인: "review",
        "정산 운영": "settlement",
        "모의 자금관리": "funds",
        리포트: "reports",
        "플랫폼 관리": "platform",
        "업종 템플릿": "industry",
        "입점사 관리": "merchant",
      }[label] || "industry",
    );
  if (!canAccessBankPage(state.user, state.page)) {
    const label = bankConsoleMenus.find(([key]) => key === state.page)?.[1] ?? "이";
    return (
      <Panel>
        <h2>접근 권한이 없습니다</h2>
        <p>
          {label} 화면은 {bankPageOwners(state.page)}만 열 수 있습니다.
        </p>
      </Panel>
    );
  }
  const props = { ...legacyState, navigate };
  switch (state.page) {
    case "industry":
      return (
        <div className="bank-mockup">
          <Templates {...state} />
        </div>
      );
    case "platform":
      return (
        <div className="bank-mockup">
          <Platforms {...state} />
        </div>
      );
    case "merchant":
      return <BankMerchants {...state} />;
    case "review":
      return <Approvals {...state} />;
    case "dashboard":
      // 담당자: 최종관 / 날짜: 2026-12-06 / 기능: 가짜 샘플 대신 역할별 실데이터 대시보드(정산·등록·승인)를 보여 줍니다.
      return <BankRoleDashboard user={state.user} navigate={navigate} />;
    case "settlement":
      return (
        <>
          <Operations {...props} />
        </>
      );
    case "funds":
      return (
        <>
          <Head title="모의 자금관리" />
          <Funds {...props} />
        </>
      );
    case "reports":
      return <Reports key={state.user?.user_id ?? null} platforms={state.platforms} />;
    default:
      return null;
  }
}
