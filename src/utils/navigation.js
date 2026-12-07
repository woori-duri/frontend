/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 경로 기반 화면 이동을 알리고 기존 해시 주소를 동일한 화면의 일반 URL로 변환합니다.
 */
import { bankConsoleMenus } from "../constants/bankNavigation.js";

export const LOCATION_CHANGE_EVENT = "wooriduri:location-change";
const bankPages = new Set([
  ...bankConsoleMenus.map(([id]) => id),
  "platform-contract",
  "approval",
  "approvals",
]);

/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 이전 은행·로그인·체험 해시 링크를 검색 조건을 유지한 일반 경로로 바꿉니다.
 */
export function legacyHashPath({ hash, search = "" }) {
  if (!hash) return null;
  const legacy = hash.replace(/^#\/?/, "").replace(/\/$/, "");
  const [path, query] = legacy.split("?");
  let target;
  if (!path) target = "/";
  else if (["login", "trial", "bank", "bank/login"].includes(path)) target = `/${path}`;
  else if (bankPages.has(path)) target = `/bank/${path}`;
  else return null;
  const params = new URLSearchParams(search);
  for (const [key, value] of new URLSearchParams(query)) params.set(key, value);
  return target + (params.size ? `?${params}` : "");
}

/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 문서를 다시 로드하지 않고 경로를 변경하며 화면 상태 구독자에게 이동을 알립니다.
 */
export function navigateTo(path, { replace = false } = {}) {
  const url = new URL(path, window.location.origin);
  if (url.origin !== window.location.origin || url.hash) throw new Error("잘못된 화면 경로입니다.");
  const target = url.pathname + url.search;
  if (target === window.location.pathname + window.location.search && !window.location.hash) return;
  window.history[replace ? "replaceState" : "pushState"](null, "", target);
  window.dispatchEvent(new Event(LOCATION_CHANGE_EVENT));
}

/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 초기 진입 또는 이전 해시 링크 이동 시 현재 기록을 새 경로로 교체합니다.
 */
export function migrateLegacyHash() {
  const path = legacyHashPath(window.location);
  if (path !== null) navigateTo(path, { replace: true });
}
