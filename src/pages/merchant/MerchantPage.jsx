/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 입점사 정산 내역 표에서 매출, 취소, 수수료와 지급액을 오른쪽으로 정렬합니다.
 */
import { money } from "../../utils/format.js";
import Icon from "../../components/ui/Icon.jsx";
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Panel from "../../components/ui/Panel.jsx";
import Timeline from "../../components/settlement/Timeline.jsx";
import Statement from "../../components/settlement/Statement.jsx";
import InquiryForm from "../../components/settlement/InquiryForm.jsx";

function MerchantPage({ page, data, setData, setDrawer, setToast, inquiryText, setInquiryText }) {
  const merchantPayment = data.payments[1];
  if (page === "내 정산 대시보드")
    return (
      <>
        <div className="scope-banner merchant">
          <Icon name="users" />
          <span>
            현재 입점사 <b>한강분식</b>
          </span>
          <small>우리배달 · 계좌 우리 1002-***-3842</small>
        </div>
        <div className="stats merchant-stats">
          <StatCard
            label="정산 예정액"
            value={money(merchantPayment.state === "완료" ? 0 : 100000)}
            note="2025. 06. 20 지급 예정"
          />
          <StatCard
            label="지급 완료액"
            value={money(merchantPayment.state === "완료" ? 100000 : 0)}
            note="6월 누적"
            tone="green"
          />
          <StatCard
            label="보류·실패"
            value={["보류", "실패"].includes(merchantPayment.state) ? "1 건" : "0 건"}
            note={merchantPayment.reason || "현재 문제 없음"}
            tone="orange"
          />
        </div>
        <div className="grid-main">
          <Panel title="다음 지급">
            <div className="next-payment">
              <span>2025. 06. 20 (금)</span>
              <b>{money(100000)}</b>
              <Status>{merchantPayment.state}</Status>
            </div>
            <div className="amount-equation small-equation">
              <div>
                <span>주문 매출</span>
                <b>{money(111111)}</b>
              </div>
              <i>−</i>
              <div>
                <span>플랫폼 수수료</span>
                <b>{money(11111)}</b>
              </div>
              <i>=</i>
              <div>
                <span>최종 지급액</span>
                <b>{money(100000)}</b>
              </div>
            </div>
            <Button variant="ghost" onClick={() => setDrawer("한강분식 지급 상세")}>
              왜 이 금액인지 보기
            </Button>
          </Panel>
          <Panel title="지금 어느 단계인가요?">
            <Timeline current={merchantPayment.state === "완료" ? 6 : data.approved ? 4 : 3} />
          </Panel>
        </div>
      </>
    );
  if (page === "정산 예정·내역")
    return (
      <>
        <div className="filter-bar">
          <select>
            <option>전체 상태</option>
            <option>지급 예정</option>
            <option>완료</option>
          </select>
          <input type="date" defaultValue="2025-06-01" />
          <input type="date" defaultValue="2025-06-30" />
          <Button variant="ghost">조회</Button>
        </div>
        <Panel title="내 정산 내역">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>회차</th>
                  <th className="num">매출</th>
                  <th className="num">취소</th>
                  <th className="num">수수료</th>
                  <th className="num">최종 지급액</th>
                  <th>예정일</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                <tr onClick={() => setDrawer("한강분식 지급 상세")}>
                  <td>
                    <b>2025년 6월 2차</b>
                    <small>주문 ORD-618-01</small>
                  </td>
                  <td className="num" data-quantity="true">
                    {money(111111)}
                  </td>
                  <td className="num" data-quantity="true">
                    {money(0)}
                  </td>
                  <td className="num" data-quantity="true">
                    {money(11111)}
                  </td>
                  <td className="num" data-quantity="true">
                    <b>{money(100000)}</b>
                  </td>
                  <td>2025. 06. 20</td>
                  <td>
                    <Status>{merchantPayment.state}</Status>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      </>
    );
  if (page === "정산 명세서") return <Statement data={data} merchant setDrawer={setDrawer} />;
  if (page === "지급 계좌")
    return (
      <Panel title="등록된 모의 지급 계좌">
        <div className="bank-account">
          <span className="bank-logo">W</span>
          <div>
            <span>우리은행 모의 계좌</span>
            <b>1002-***-3842</b>
            <small>예금주 한강분식</small>
          </div>
          <Status tone={data.accountRequest ? "orange" : "green"}>
            {data.accountRequest ? "변경 검토 중" : "지급 가능"}
          </Status>
        </div>
        <div className="notice blue">
          <b>계좌 변경은 즉시 적용되지 않습니다.</b>
          <span>요청 후 은행 검토가 끝나면 다음 정산부터 적용됩니다.</span>
        </div>
        <Button
          disabled={data.accountRequest}
          onClick={() => {
            setData((d) => ({ ...d, accountRequest: true }));
            setToast("계좌 변경 요청을 접수했습니다. 현재 계좌는 그대로 유지됩니다.");
          }}
        >
          계좌 변경 요청
        </Button>
      </Panel>
    );
  return (
    <InquiryForm
      title="정산 문의·이의제기"
      inquiryText={inquiryText}
      setInquiryText={setInquiryText}
      submitted={data.inquiry}
      onSubmit={() => {
        if (!inquiryText.trim()) {
          setToast("문의 내용을 입력해 주세요.");
          return;
        }
        setData((d) => ({ ...d, inquiry: true, inquiryText }));
        setToast("이의제기가 접수되었습니다. 문의만으로 금액과 잔액은 바뀌지 않습니다.");
      }}
    />
  );
}

export default MerchantPage;
