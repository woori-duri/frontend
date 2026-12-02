/**
 * 담당자: 김다윤
 * 날짜: 2026-12-02
 * 기능: 플랫폼명과 업종 선택부터 정책·계약·승인까지 등록 단계를 표시합니다.
 */
export default function Steps({ step }) {
  return (
    <div className="steps">
      {[
        "플랫폼·업종 선택",
        "제휴 플랫폼 연동",
        "정산 정책·지급보류",
        "계약서·입점사 확인",
        "최종 승인 요청",
      ].map((s, i) => (
        <div key={s} className={step === i + 1 ? "current" : step > i + 1 ? "done" : ""}>
          <b>{i + 1}</b>
          {s}
        </div>
      ))}
    </div>
  );
}
