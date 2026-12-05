/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 기존 은행 시연 계정의 역할과 템플릿 소유권·상태에 따른 화면 권한을 판단합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 시연 계정 역할 대신 백엔드 로그인 역할(BANK_REGISTRAR·BANK_APPROVER·BANK_OPERATOR·SUPER_ADMIN)로 화면 권한을 판단하도록 바꿉니다.
 *       DB 템플릿은 작성자 정보가 없어, 작성자가 없으면 소유권 검사를 하지 않습니다.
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

export function canAccessBankPage(user, page) {
  return page === "review" ? isApprover(user) : isBankUser(user);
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

/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 은행 메뉴의 주소 및 직접 입력한 심사 주소를 기존 화면 식별자로 변환합니다.
 */
export function bankPageFromLocation({ hash, pathname }) {
  const route = (hash || pathname)
    .replace(/^#/, "")
    .replace(/^\/+|\/+$/g, "")
    .split("/")[0];
  if (route === "platform-contract") return "platform";
  if (["review", "approval", "approvals"].includes(route)) return "review";
  return bankConsoleMenus.some(([name]) => name === route) ? route : "industry";
}
