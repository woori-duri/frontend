/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 은행 화면의 직접 접근 권한을 확인하고 기존 메뉴와 업무 페이지를 연결합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 정산 운영·모의 자금관리가 실제 데이터를 쓰게 되어 두 화면 위의 가짜 샘플 시나리오 칸을 뺐습니다(대시보드는 유지).
 */
import ScenarioBar from "../../components/settlement/ScenarioBar.jsx";
import Templates from "../../pages/bank/Templates.jsx";
import Platforms from "../../pages/bank/Platforms.jsx";
import Approvals from "../../pages/bank/Approvals.jsx";
import BankMerchants from "../../pages/bank/BankMerchants.jsx";
import BankDashboard from "../../pages/bank/BankDashboard.jsx";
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
  const scenario = (
    <ScenarioBar
      data={legacyState.data}
      applyScenario={legacyState.applyScenario}
      reset={legacyState.reset}
    />
  );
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
      return (
        <>
          <Head title="대시보드" desc="오늘의 정산 흐름과 조치가 필요한 항목을 확인합니다." />
          {scenario}
          <BankDashboard {...props} bank={state} />
        </>
      );
    case "settlement":
      return (
        <>
          <Head title="정산 운영" desc="회차별 처리 상태와 지급 결과를 확인합니다." />
          <Operations {...props} />
        </>
      );
    case "funds":
      return (
        <>
          <Head title="모의 자금관리" desc="모의 잔액과 지급 원장을 확인합니다." />
          <Funds {...props} />
        </>
      );
    case "reports":
      return (
        <>
          <Head title="리포트" desc="정산 처리 현황을 확인합니다." />
          <Reports />
        </>
      );
    default:
      return null;
  }
}
