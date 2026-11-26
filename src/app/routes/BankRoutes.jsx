/**
 * 담당자: 최윤하
 * 원 작성자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 은행 업무 화면을 연결하고 리포트 진입 제목과 설명을 표시합니다.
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
import { Head } from "../../components/ui/BankControls.jsx";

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
      return <Templates {...state} />;
    case "platform":
      return <Platforms {...state} />;
    case "merchant":
      return <BankMerchants {...state} />;
    case "review":
      return <Approvals {...state} />;
    case "dashboard":
      return (
        <>
          <Head title="대시보드" desc="오늘의 정산 흐름과 조치가 필요한 항목을 확인합니다." />
          {scenario}
          <BankDashboard {...props} />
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
