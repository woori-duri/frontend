/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본 은행 콘솔과 기존 플랫폼·입점자 화면의 공통 상태 및 레이아웃을 조립합니다.
 */
import BankConsole from "./components/layout/BankConsole.jsx";
import useBankConsole from "./hooks/useBankConsole.js";
import Icon from "./components/ui/Icon.jsx";
import ScenarioBar from "./components/settlement/ScenarioBar.jsx";
import DetailDrawer from "./components/overlays/DetailDrawer.jsx";
import ActionModal from "./components/overlays/ActionModal.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";
import Header from "./components/layout/Header.jsx";
import PageHeader from "./components/layout/PageHeader.jsx";
import AppRoutes from "./app/AppRoutes.jsx";
import useDemoState from "./hooks/useDemoState.js";

function App() {
  const state = useDemoState();
  const bankState = useBankConsole();
  const {
    role,
    page,
    mobileOpen,
    setMobileOpen,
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
    <div className="app">
      <Sidebar role={role} page={page} mobileOpen={mobileOpen} navigate={navigate} />
      {mobileOpen && <button className="scrim" onClick={() => setMobileOpen(false)} />}
      <div className="workspace">
        <Header role={role} setMobileOpen={setMobileOpen} navigateRole={navigateRole} />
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
