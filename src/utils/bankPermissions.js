/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 해시 대신 일반 URL 경로로 화면을 이동하고 기존 로그인·메뉴 동작을 유지합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 기존 은행 시연 계정의 역할과 템플릿 소유권·상태에 따른 화면 권한을 판단합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 백엔드 로그인 역할(BANK_REGISTRAR·BANK_APPROVER·BANK_OPERATOR·SUPER_ADMIN)로 메뉴별 화면 권한과 역할별 첫 화면을 정합니다.
 *       메뉴별 역할은 백엔드 권한 규칙(AccessPolicy)과 같게 맞춥니다. DB 템플릿은 작성자 정보가 없어, 작성자가 없으면 소유권 검사를 하지 않습니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 승인 담당자의 기본 로그인 경로를 기존 역할별 대시보드로 연결합니다.
 */
import { bankConsoleMenus } from "../constants/bankNavigation.js";

const BANK_ROLES = ["BANK_REGISTRAR", "BANK_APPROVER", "BANK_OPERATOR"];
const hasRole = (user, role) => Boolean(user?.roles?.includes(role));

export const isWriter = (user) => hasRole(user, "BANK_REGISTRAR");
export const isApprover = (user) => hasRole(user, "BANK_APPROVER");
export const isOperator = (user) => hasRole(user, "BANK_OPERATOR");
export const isBankUser = (user) => BANK_ROLES.some((role) => hasRole(user, role));

const ROLE_LABELS = {
  SUPER_ADMIN: "전체 권한",
  BANK_REGISTRAR: "등록 담당자",
  BANK_APPROVER: "승인 담당자",
  BANK_OPERATOR: "정산 담당자",
};
export const bankRoleLabel = (user) => ROLE_LABELS[user?.role] ?? "은행 담당자";

const REGISTRAR = "BANK_REGISTRAR";
const APPROVER = "BANK_APPROVER";
const OPERATOR = "BANK_OPERATOR";

/** 메뉴별로 열 수 있는 역할입니다. 왼쪽 메뉴는 모두 보이고, 권한이 없으면 화면 안에서 안내합니다. */
const PAGE_ROLES = {
  dashboard: [REGISTRAR, APPROVER, OPERATOR],
  industry: [REGISTRAR, APPROVER, OPERATOR],
  platform: [REGISTRAR, APPROVER, OPERATOR],
  merchant: [REGISTRAR, APPROVER, OPERATOR],
  review: [APPROVER],
  settlement: [OPERATOR],
  funds: [OPERATOR],
  reports: [REGISTRAR, APPROVER, OPERATOR],
};

export function canAccessBankPage(user, page) {
  const allowed = PAGE_ROLES[page];
  return allowed ? allowed.some((role) => hasRole(user, role)) : isBankUser(user);
}

/** 권한 없음 화면에 보여 줄, 이 메뉴를 열 수 있는 담당자 이름입니다. */
export function bankPageOwners(page) {
  return (PAGE_ROLES[page] ?? []).map((role) => ROLE_LABELS[role]).join(", ");
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 정산 담당자는 정산 운영, 등록 담당자는 업종 템플릿, 승인 담당자와 전체 권한 계정은 대시보드를 첫 화면으로 엽니다.
 */
export function bankHomePage(user) {
  if (user?.role === "SUPER_ADMIN") return "dashboard";
  if (isOperator(user)) return "settlement";
  if (isApprover(user)) return "dashboard";
  if (isWriter(user)) return "industry";
  return "dashboard";
}

export function ownsTemplate(user, template) {
  return user?.user_id != null && template?.created_by === user.user_id;
}

export function canEditTemplate(user, template) {
  return (
    isWriter(user) &&
    (template?.created_by == null || ownsTemplate(user, template)) &&
    ["DRAFT", "REJECTED"].includes(template.status)
  );
}

export function canDecideTemplate(user, template) {
  return isApprover(user) && template?.status === "IN_REVIEW" && !ownsTemplate(user, template);
}

const routeOf = ({ pathname }) => {
  const parts = pathname.replace(/^\/+|\/+$/g, "").split("/");
  return parts[0] === "bank" ? parts[1] || "" : parts[0];
};

/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 주소가 은행 업무 화면(#industry 등)을 가리키는지, 은행 로그인(#/bank/login)까지 포함해 은행 쪽 주소인지 판단합니다.
 */
export function isBankPageRoute(location) {
  const route = routeOf(location);
  return (
    ["platform-contract", "review", "approval", "approvals"].includes(route) ||
    bankConsoleMenus.some(([name]) => name === route)
  );
}
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 루트 주소의 기본 로그인 화면을 은행으로 정하고 명시적인 은행 주소와 업무 경로를 판별합니다.
 */
export const isBankRoute = (location) =>
  location.pathname.replace(/\/+$/, "").startsWith("/bank/") ||
  ["", "bank"].includes(routeOf(location)) ||
  isBankPageRoute(location);

/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 은행 메뉴의 주소 및 직접 입력한 심사 주소를 기존 화면 식별자로 변환합니다.
 */
export function bankPageFromLocation(location) {
  const route = routeOf(location);
  if (route === "platform-contract") return "platform";
  if (["review", "approval", "approvals"].includes(route)) return "review";
  return bankConsoleMenus.some(([name]) => name === route) ? route : "industry";
}
