/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
import Icon from "../ui/Icon.jsx";
import Status from "../ui/Status.jsx";
import Button from "../ui/Button.jsx";
import Panel from "../ui/Panel.jsx";

function InquiryForm({ title, inquiryText, setInquiryText, submitted, onSubmit }) {
  return (
    <div className="two-col">
      <Panel title={title}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="inquiry-form"
        >
          <label>
            <span>정산 건 선택</span>
            <select>
              <option>2025년 6월 2차 · 한강분식 · 100,000 원</option>
            </select>
          </label>
          <label>
            <span>문의 유형</span>
            <select>
              <option>금액 산식 확인</option>
              <option>지급 지연</option>
              <option>이의제기</option>
            </select>
          </label>
          <label>
            <span>문의·증빙 메모</span>
            <textarea
              value={inquiryText}
              onChange={(e) => setInquiryText(e.target.value)}
              placeholder="확인이 필요한 내용을 구체적으로 입력해 주세요."
            />
          </label>
          <div className="notice blue">
            <span>문의 제출만으로 정산 금액, 계좌 또는 원장 잔액은 변경되지 않습니다.</span>
          </div>
          <Button type="submit">문의 제출</Button>
        </form>
      </Panel>
      <Panel title="처리 상태">
        {submitted ? (
          <div className="inquiry-result">
            <Status>접수됨</Status>
            <h3>담당자가 확인 중입니다.</h3>
            <p>{inquiryText}</p>
            <div className="event-list">
              <p>
                <i className="blue" />
                문의 접수<small>오늘 10:21</small>
              </p>
              <p>
                <i />
                은행 답변 대기<small>영업일 기준 1일 이내</small>
              </p>
            </div>
          </div>
        ) : (
          <div className="empty">
            <Icon name="file" size={30} />
            <b>아직 접수된 문의가 없습니다.</b>
            <span>왼쪽 양식을 작성하면 처리 상태를 확인할 수 있습니다.</span>
          </div>
        )}
      </Panel>
    </div>
  );
}

export default InquiryForm;
