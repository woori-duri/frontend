/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 플랫폼 거래·정산과 입점자 정산 예정·내역이 함께 쓰는 정산 상태 이름·색과, 주문 한 건의 진행 단계(주문→이용 완료→승인→지급일→지급 완료)를 만듭니다.
 */
import { day } from "../components/dashboard/DashboardParts.jsx";

export const SETTLEMENT_STATUS = {
  PAID: ["지급 완료", "green"],
  DUE: ["지급일 대기", "blue"],
  PENDING: ["계산 중", "blue"],
  WAITING_USAGE: ["이용 전", "orange"],
  HELD: ["보류", "red"],
};

export const STATUS_ORDER = ["ALL", "PAID", "DUE", "PENDING", "WAITING_USAGE", "HELD"];

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 주문 한 건의 현재 상태로 주문 접수→서비스 이용 완료→정산 승인→지급일→지급 완료 단계를 완료·대기·보류로 나눕니다.
 */
export function settlementSteps(o) {
  const used = o.status !== "WAITING_USAGE" && o.usedDate;
  const approved = o.status === "DUE" || o.status === "PAID";
  return [
    { title: "주문 접수", time: day(o.orderedDate), tone: "DONE" },
    {
      title: "서비스 이용 완료",
      detail: used ? null : "이용이 끝나야 정산 대상이 됩니다",
      time: used ? day(o.usedDate) : "대기",
      tone: used ? "DONE" : "WAIT",
    },
    {
      title: "정산 계산·은행 승인",
      detail:
        o.status === "HELD"
          ? o.reason
          : o.status === "PENDING"
            ? "은행이 계산·승인 중입니다"
            : null,
      time: approved ? "완료" : o.status === "HELD" ? "보류" : "대기",
      tone: approved ? "DONE" : o.status === "HELD" ? "HOLD" : "WAIT",
    },
    {
      title: "지급일",
      detail: o.status === "DUE" ? "영업일 기준으로 정해진 날 지급됩니다" : null,
      time: o.payoutDate ? day(o.payoutDate) : "미정",
      tone: o.status === "PAID" ? "DONE" : "WAIT",
    },
    {
      title: "입점사 지급 완료",
      time: o.paidDate ? day(o.paidDate) : "대기",
      tone: o.status === "PAID" ? "DONE" : "WAIT",
    },
  ];
}
