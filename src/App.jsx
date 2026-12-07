/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 기존 역할별 화면과 인증 상태를 유지하며 일반 URL 경로로 로그인·체험 화면을 선택합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 실데이터 대시보드 화면에서는 공통 머리글과 가짜 샘플 시나리오 칸을, 플랫폼 거래·정산·입점사 관리·정산 명세·문의·보완 요청과 입점자 정산 예정·내역·정산 명세서·지급 계좌·문의·이의제기에서는 샘플 시나리오 칸을 숨깁니다. 로그인 상태에 따라 기업 로그인(#/login)·은행 로그인(#/bank/login)·은행 콘솔·플랫폼/입점자 화면 중 하나를 고르고,
 *       상단 바에 로그인한 회사 이름을 넘깁니다. 전체 권한 계정만 은행↔플랫폼·입점자 화면을 전환할 수 있습니다.
 *       API가 401이면 로그인 화면으로 보내고(은행은 다시 로그인하면 같은 화면으로 복귀), 403이면 권한 없음 알림을 띄웁니다.
 *       #/trial은 로그인 없이 도입 전 체험 화면을 보여 줍니다.
 */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 역할별 공통 머리글에 제목과 화면 안내를 표시합니다. */
import BankConsole from "./components/layout/BankConsole.jsx";
import BusinessLogin from "./pages/login/BusinessLogin.jsx";
import PublicTrial from "./pages/login/PublicTrial.jsx";
import useParticipantSession, { participantRoleName } from "./hooks/useParticipantSession.js";
import useLocationPath from "./hooks/useLocationPath.js";
import { isBankRoute } from "./utils/bankPermissions.js";
import { useEffect } from "react";
import {
  AUTH_EXPIRED_EVENT,
  AUTH_FORBIDDEN_EVENT,
  installAuthResponseGuard,
} from "./utils/authApi.js";

installAuthResponseGuard();
import useBankConsole from "./hooks/useBankConsole.js";
import Icon from "./components/ui/Icon.jsx";
import ScenarioBar from "./components/settlement/ScenarioBar.jsx";
import DetailDrawer from "./components/overlays/DetailDrawer.jsx";
import ActionModal from "./components/overlays/ActionModal.jsx";
import ParticipantNavigation from "./components/layout/ParticipantNavigation.jsx";
import PageHeader from "./components/layout/PageHeader.jsx";
import AppRoutes from "./app/AppRoutes.jsx";
import useDemoState from "./hooks/useDemoState.js";

const LIVE_DASHBOARDS = ["대시보드", "내 정산 대시보드"];
const LIVE_PLATFORM_PAGES = ["거래·정산", "입점사 관리", "정산 명세", "문의·보완 요청"];
const LIVE_MERCHANT_PAGES = ["정산 예정·내역", "정산 명세서", "지급 계좌", "문의·이의제기"];

function App() {
  const state = useDemoState();
  const bankState = useBankConsole();
  const participant = useParticipantSession({
    onSignedIn: (account) => state.navigateRole(participantRoleName(account)),
  });
  const path = useLocationPath();
  const signedIn = Boolean(participant.user || bankState.user);
  useEffect(() => {
    if (!signedIn) return undefined;
    const expired = () => {
      state.setDrawer(null);
      state.closeModal();
      if (participant.user) participant.expireSession();
      else bankState.expireSession();
      state.navigateRole("은행 관리자");
    };
    const forbidden = () => state.setToast("이 작업을 할 권한이 없습니다.");
    window.addEventListener(AUTH_EXPIRED_EVENT, expired);
    window.addEventListener(AUTH_FORBIDDEN_EVENT, forbidden);
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, expired);
      window.removeEventListener(AUTH_FORBIDDEN_EVENT, forbidden);
    };
  }, [signedIn, participant.user, bankState.user]);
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

  // 도입 전 체험은 아직 계정이 없는 예비 플랫폼용이라 로그인 여부와 관계없이 연다.
  if (path === "/trial") return <PublicTrial />;
  const bankUser = bankState.user;
  const superAdmin = bankUser?.role === "SUPER_ADMIN";
  if (!participant.user && !bankUser) {
    if (participant.checking || bankState.authChecking)
      return <div className="bank-console" aria-busy="true" />;
    if (isBankRoute(window.location)) return <BankConsole state={bankState} legacyState={state} />;
    return <BusinessLogin {...participant} />;
  }
  if (!participant.user && !(superAdmin && role !== "은행 관리자"))
    return <BankConsole state={bankState} legacyState={state} />;

  const viewer = participant.user ?? bankUser;
  const companyName = role === "플랫폼 운영자" ? viewer.platform_name : viewer.merchant_name;
  const logout = async () => {
    setDrawer(null);
    closeModal();
    if (participant.user) await participant.logout();
    else bankState.logout();
    navigateRole("은행 관리자");
  };

  return (
    <div className="app won-participant-shell">
      {/* 담당자: 최종관 / 날짜: 2026-12-05 / 기능: 상단 바를 본문 밖으로 옮겨 은행 화면처럼 전체 폭으로 깔고, 왼쪽 위 빈칸을 없앱니다. */}
      <ParticipantNavigation
        role={role}
        page={page}
        navigate={navigate}
        navigateRole={navigateRole}
        companyName={companyName}
        canSwitchRole={superAdmin && !participant.user}
        onLogout={logout}
      />
      <div className="workspace">
        <main>
          {/* 담당자: 최종관 / 날짜: 2026-12-06 / 기능: 실데이터 대시보드는 자체 머리글을 쓰므로 공통 머리글과 가짜 샘플 시나리오 칸을 숨깁니다. */}
          {!LIVE_DASHBOARDS.includes(page) && <PageHeader page={page} setDrawer={setDrawer} />}
          {/* 담당자: 최종관 / 날짜: 2026-12-06 / 기능: 실데이터로 바꾼 플랫폼 거래·정산·입점사 관리·정산 명세·문의·보완 요청과 입점자 정산 예정·내역·정산 명세서·지급 계좌·문의·이의제기에서도 가짜 샘플 시나리오 칸을 숨깁니다. */}
          {!LIVE_DASHBOARDS.includes(page) &&
            !(role === "플랫폼 운영자" && LIVE_PLATFORM_PAGES.includes(page)) &&
            !(role === "입점자" && LIVE_MERCHANT_PAGES.includes(page)) && (
              <ScenarioBar data={data} applyScenario={applyScenario} reset={reset} />
            )}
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
