import InquiryForm from "../../components/settlement/InquiryForm.jsx";

function Inquiries({ data, setData, setToast, inquiryText, setInquiryText }) {
  return (
    <InquiryForm
      title="은행에 문의하기"
      inquiryText={inquiryText}
      setInquiryText={setInquiryText}
      submitted={data.inquiry}
      onSubmit={() => {
        if (!inquiryText.trim()) {
          setToast("문의 내용을 입력해 주세요.");
          return;
        }
        setData((d) => ({ ...d, inquiry: true, inquiryText }));
        setToast("문의가 접수되었습니다. 운영 정산과 원장은 변경되지 않습니다.");
      }}
    />
  );
}

export default Inquiries;
