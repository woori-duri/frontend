/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 기존 역할별 업무 상태를 유지하며 목업의 공통 상단 탐색 레이아웃을 조립합니다.
 */
import BankConsole from "./components/layout/BankConsole.jsx";
import useBankConsole from "./hooks/useBankConsole.js";
import Icon from "./components/ui/Icon.jsx";
import ScenarioBar from "./components/settlement/ScenarioBar.jsx";
import DetailDrawer from "./components/overlays/DetailDrawer.jsx";
import ActionModal from "./components/overlays/ActionModal.jsx";
import ParticipantNavigation from "./components/layout/ParticipantNavigation.jsx";
import PageHeader from "./components/layout/PageHeader.jsx";
import AppRoutes from "./app/AppRoutes.jsx";
import useDemoState from "./hooks/useDemoState.js";

function App() {
  const state = useDemoState();
  const bankState = useBankConsole();
  const {
    role,
    page,
    navigate,
    navigateRole,
    data,
    setDrawer,
    drawer,
    modal,
    toast,
    reason,
    setReason,
    applyScenario,
    reset,
    closeModal,
    confirmModal,
  } = state;

  if (role === "은행 관리자") return <BankConsole state={bankState} legacyState={state} />;

  return (
    <div className="app won-participant-shell">
      {/* 담당자: 최종관 / 날짜: 2026-12-05 / 기능: 상단 바를 본문 밖으로 옮겨 은행 화면처럼 전체 폭으로 깔고, 왼쪽 위 빈칸을 없앱니다. */}
      <ParticipantNavigation
        role={role}
        page={page}
        navigate={navigate}
        navigateRole={navigateRole}
      />
      <div className="workspace">
        <main>
          <PageHeader role={role} page={page} setDrawer={setDrawer} />
          <ScenarioBar data={data} applyScenario={applyScenario} reset={reset} />
          <AppRoutes {...state} />
        </main>
      </div>
      {drawer && <DetailDrawer title={drawer} data={data} onClose={() => setDrawer(null)} />}
      {modal && (
        <ActionModal
          title={modal}
          reason={reason}
          setReason={setReason}
          onClose={closeModal}
          onConfirm={confirmModal}
        />
      )}
      {toast && (
        <div className="toast">
          <Icon name="check" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
