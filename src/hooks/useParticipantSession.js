/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 해시 대신 일반 URL 경로로 화면을 이동하고 기존 로그인·메뉴 동작을 유지합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 플랫폼·입점사 계정의 기업 로그인 상태를 관리하고, 새로고침해도 로그인 쿠키가 유효하면 되살리며, 만료되면 기업 로그인으로 돌려보냅니다.
 */
import { navigateTo } from "../utils/navigation.js";
import { useEffect, useState } from "react";
import { fetchCurrentUser, loginWithServer, logoutFromServer } from "../utils/authApi.js";

const PARTICIPANT_ROLES = { PLATFORM: "플랫폼 운영자", MERCHANT: "입점자" };

/** 기업 로그인으로 들어올 수 있는 계정인지 확인합니다. 은행 계정과 전체 권한 계정은 은행 로그인을 씁니다. */
export const isParticipantUser = (user) => Boolean(PARTICIPANT_ROLES[user?.role]);

/** 로그인 역할을 기존 화면의 역할 이름(플랫폼 운영자·입점자)으로 바꿉니다. */
export const participantRoleName = (user) => PARTICIPANT_ROLES[user?.role] ?? null;

export default function useParticipantSession({ onSignedIn } = {}) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [login, setLogin] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((account) => {
        if (active && isParticipantUser(account)) {
          setUser(account);
          onSignedIn?.(account);
        }
      })
      .finally(() => active && setChecking(false));
    return () => {
      active = false;
    };
  }, []);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-05
   * 기능: 백엔드 로그인 API로 로그인하고, 플랫폼·입점사 계정이 아니면 쿠키를 지우고 은행 로그인을 안내합니다.
   */
  async function signIn() {
    setErr("");
    try {
      const account = await loginWithServer(login, pw);
      if (!isParticipantUser(account)) {
        await logoutFromServer();
        return setErr(
          "플랫폼·입점사 계정으로 로그인해 주세요. 은행 담당자는 은행 업무 로그인을 이용해 주세요.",
        );
      }
      navigateTo("/login", { replace: true });
      setUser(account);
      onSignedIn?.(account);
    } catch (error) {
      setErr(error.message);
    } finally {
      setPw("");
    }
  }

  async function logout() {
    await logoutFromServer();
    setUser(null);
    setLogin("");
    setErr("");
    navigateTo("/login", { replace: true });
  }

  function expireSession() {
    setUser(null);
    setPw("");
    setErr("로그인 시간이 끝났습니다. 다시 로그인해 주세요.");
    navigateTo("/login", { replace: true });
  }

  return { user, checking, login, setLogin, pw, setPw, err, signIn, logout, expireSession };
}
