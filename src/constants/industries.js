/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본의 6개 업종 및 정산 정책 항목 정의를 제공합니다.
 */
import { sourceDatabase } from "../data/sourceDatabase.js";

export const industries = sourceDatabase.industry;
export const policyKeys = [
  "recipients",
  "fee_policy",
  "confirm_rule",
  "settlement_cycle",
  "refund_policy",
  "custom_fields",
];
export const policyLabels = [
  "수취 대상",
  "수수료 정책",
  "거래 확정 시점",
  "정산 지급기한",
  "취소·환불 처리",
  "업종 특화 항목",
];
