/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 기존 은행 시연 계정의 역할과 템플릿 소유권·상태에 따른 화면 권한을 판단합니다.
 */
import { bankConsoleMenus } from "../constants/bankNavigation.js";

export const isWriter = (user) => user?.role === "TEMPLATE_MANAGER";
export const isApprover = (user) => user?.role === "APPROVER";
export const bankRoleLabel = (user) => (isApprover(user) ? "승인 담당자" : "작성 담당자");

export function canAccessBankPage(user, page) {
  return page === "review" ? isApprover(user) : isWriter(user) || isApprover(user);
}

export function ownsTemplate(user, template) {
  return user?.user_id != null && template?.created_by === user.user_id;
}

export function canEditTemplate(user, template) {
  return (
    isWriter(user) &&
    ownsTemplate(user, template) &&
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
