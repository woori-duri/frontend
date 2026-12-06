/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 플랫폼 운영자의 문의·보완 요청 화면에서 소속 입점사 정산 건을 검색해 골라 은행에 문의·자료 보완을 접수하고, 남긴 문의의 처리 상태와 은행 답변을 실데이터로 보여 줍니다.
 */
import InquiryDesk from "../../components/settlement/InquiryDesk.jsx";

export default function PlatformInquiries() {
  return (
    <InquiryDesk
      apiBase="/api/settlements/inquiries/platform"
      pickerUrl="/api/analytics/platform/transactions"
      types={["SUPPLEMENT", "AMOUNT", "DELAY", "DISPUTE", "ACCOUNT", "OTHER"]}
      title="은행에 문의·보완 요청"
      placeholder="보완할 자료나 확인이 필요한 내용을 입력해 주세요. 예: ORD-… 주문의 탑승 완료 증빙을 보완합니다."
      showMerchant
    />
  );
}
