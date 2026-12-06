/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 백엔드 로그인·로그아웃·내 정보 API를 호출해 화면용 사용자 정보로 바꾸고, 401·403 응답을 화면에 알립니다.
 */

/** 서버 응답(camelCase)을 기존 은행 화면이 쓰는 사용자 형식으로 바꿉니다. */
function toSessionUser(body) {
  return {
    user_id: body.userId,
    username: body.username,
    name: body.username,
    role: body.role,
    roles: body.roles ?? [body.role],
    platform_id: body.platformId ?? null,
    platform_name: body.platformName ?? null,
    merchant_id: body.merchantId ?? null,
    merchant_name: body.merchantName ?? null,
  };
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 아이디·비밀번호로 로그인하고, 성공하면 서버가 내려준 로그인 쿠키와 사용자 정보를 받습니다.
 */
export async function loginWithServer(username, password) {
  let response;
  try {
    response = await apiFetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim(), password }),
    });
  } catch {
    throw new Error("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (response.status === 401 || response.status === 400)
    throw new Error("아이디 또는 비밀번호를 확인하세요.");
  if (!response.ok) throw new Error("로그인 처리 중 오류가 발생했습니다.");
  return toSessionUser(await response.json());
}

/** 로그인 쿠키가 살아 있으면 사용자 정보를, 없거나 만료되었으면 null을 돌려줍니다. */
export async function fetchCurrentUser() {
  try {
    const response = await apiFetch("/api/auth/me", {});
    return response.ok ? toSessionUser(await response.json()) : null;
  } catch {
    return null;
  }
}

/** 서버의 로그인 쿠키를 지웁니다. 서버가 응답하지 않아도 화면 로그아웃은 계속합니다. */
export async function logoutFromServer() {
  try {
    await apiFetch("/api/auth/logout", { method: "POST" });
  } catch {
    // 화면 상태는 호출한 쪽에서 정리합니다.
  }
}

export const AUTH_EXPIRED_EVENT = "wooriduri:auth-expired";
export const AUTH_FORBIDDEN_EVENT = "wooriduri:auth-forbidden";
let guardInstalled = false;

/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 화면 곳곳의 /api 요청 응답을 한곳에서 살펴, 401이면 로그인 만료 이벤트를, 403이면 권한 없음 이벤트를 보냅니다.
 *       로그인 API(/api/auth/*)는 제외해 로그인 실패나 로그인 확인이 만료로 처리되지 않게 합니다. 응답 자체는 바꾸지 않습니다.
 */
export function installAuthResponseGuard() {
  if (guardInstalled) return;
  guardInstalled = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const response = await originalFetch(input, init);
    const url = typeof input === "string" ? input : (input?.href ?? input?.url ?? "");
    const path = new URL(url, window.location.origin).pathname;
    if (path.startsWith("/api/") && !path.startsWith("/api/auth/")) {
      if (response.status === 401) window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      else if (response.status === 403) window.dispatchEvent(new Event(AUTH_FORBIDDEN_EVENT));
    }
    return response;
  };
}
