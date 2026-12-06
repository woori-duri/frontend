/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 입점자의 문의·이의제기 화면에서 내 정산 건을 검색해 골라 은행에 문의를 접수하고, 내가 남긴 문의의 처리 상태와 은행 답변을 실데이터로 보여 줍니다.
 */
import InquiryDesk from "../../components/settlement/InquiryDesk.jsx";

export default function MerchantInquiries() {
  return (
    <InquiryDesk
      apiBase="/api/settlements/inquiries/merchant"
      pickerUrl="/api/analytics/merchant/settlements"
      types={["AMOUNT", "DELAY", "DISPUTE", "ACCOUNT", "OTHER"]}
      title="정산 문의·이의제기"
      placeholder="확인이 필요한 내용을 구체적으로 입력해 주세요. 예: 12/4 지급분 플랫폼 수수료가 계약 수수료율과 다른 것 같습니다."
    />
  );
}
