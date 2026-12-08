/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 기존 은행 업무 상태를 화면에서 강조할 경고 또는 오류 계열로 표시합니다.
 */
export const templateAttention = (status) => ({ REJECTED: "error", IN_REVIEW: "warning" })[status];

const issueTones = {
  REFUND_REQUESTED: "warning",
  CONTRACT_NOT_FOUND: "warning",
  PARTICIPANT_INACTIVE: "warning",
  TRADE_MISMATCH: "error",
  ACCOUNT_INVALID: "error",
  TRANSFER_PENDING: "error",
  TRANSFER_FAILED: "error",
};

export const issueAttention = (type) => issueTones[type];
