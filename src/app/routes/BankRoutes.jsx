/**
<<<<<<< HEAD
 * 담당자: 최윤하
 * 원 작성자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 은행 업무 화면을 연결하고 리포트 진입 제목과 설명을 표시합니다.
=======
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 은행 화면의 직접 접근 권한을 확인하고 기존 메뉴와 업무 페이지를 연결합니다.
>>>>>>> 26d6f12d98b0e13f724661ce8e2f68fb181020a3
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
import { canAccessBankPage } from "../../utils/bankPermissions.js";
import { B, Head, Panel } from "../../components/ui/BankControls.jsx";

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
    return (
      <Panel>
        <h2>접근 권한이 없습니다</h2>
        <p>심사·승인 화면은 승인 담당자만 열 수 있습니다.</p>
        <B onClick={() => state.go("industry")}>업종 템플릿으로</B>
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
          {scenario}
          <Operations {...props} />
        </>
      );
    case "funds":
      return (
        <>
          <Head title="모의 자금관리" desc="모의 잔액과 지급 원장을 확인합니다." />
          {scenario}
          <Funds {...props} />
        </>
      );
    case "reports":
      return (
        <>
          <Head
            title="데이터 분석 리포트"
            desc="결제 데이터 기반의 정산 분석과 비즈니스 인사이트를 제공합니다."
          />
          <Reports />
        </>
      );
    default:
      return null;
  }
}
