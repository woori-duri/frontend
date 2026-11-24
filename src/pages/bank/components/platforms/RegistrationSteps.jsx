/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 플랫폼 등록의 연동·상속·정책·계약·승인 단계를 표시합니다.
 */
export default function Steps({ step }) {
  return (
    <div className="steps">
      {[
        "제휴 정보 연동",
        "템플릿 상속",
        "정산 정책·지급보류",
        "계약 대조·입점사 확인",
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
