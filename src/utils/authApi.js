/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 백엔드 로그인·로그아웃·내 정보 API를 호출하고 응답을 화면용 사용자 정보로 바꿉니다.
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
    response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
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
    const response = await fetch("/api/auth/me", { credentials: "same-origin" });
    return response.ok ? toSessionUser(await response.json()) : null;
  } catch {
    return null;
  }
}

/** 서버의 로그인 쿠키를 지웁니다. 서버가 응답하지 않아도 화면 로그아웃은 계속합니다. */
export async function logoutFromServer() {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
  } catch {
    // 화면 상태는 호출한 쪽에서 정리합니다.
  }
}
