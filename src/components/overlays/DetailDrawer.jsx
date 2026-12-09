/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 상세 사이드바에서 공통 텍스트 닫기 버튼을 사용합니다. */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 상세 드로어의 거래 금액과 수수료를 숫자 기준선에 맞춰 표시합니다.
 */
import { money } from "../../utils/format.js";
import Icon from "../ui/Icon.jsx";
import Status from "../ui/Status.jsx";
import Timeline from "../settlement/Timeline.jsx";

function DetailDrawer({ title, data, onClose }) {
  const payment = data.payments.find((p) => title.includes(p.recipient));
  return (
    <>
      <button className="drawer-scrim" onClick={onClose} />
      <aside className="drawer">
        <div className="drawer-head">
          <div>
            <small>상세 정보</small>
            <h2>{title}</h2>
          </div>
          <button type="button" className="sidebar-close" onClick={onClose}>
            닫기
          </button>
        </div>
        <div className="drawer-body">
          {title === "도움말" ? (
            <>
              <div className="notice blue">
                <b>이 화면에서 할 수 있는 일</b>
                <span>
                  역할에 맞는 범위에서 정산 상태를 확인하고 필요한 조치를 진행할 수 있습니다.
                </span>
              </div>
              <h4>데이터 안내</h4>
              <p>
                모든 계좌와 거래는 시연용 모의 데이터입니다. 실제 송금망, PG, 계좌 개설, 자동 추심은
                연결되지 않습니다.
              </p>
            </>
          ) : (
            <>
              <div className="drawer-amount">
                <span>{payment ? payment.type : "총 거래금액"}</span>
                <b>{money(payment ? payment.amount : 200000)}</b>
                <Status>{payment?.state || data.roundState}</Status>
              </div>
              {payment?.reason && (
                <div className="issue-banner">
                  <Icon name="bell" />
                  <div>
                    <b>현재 상태 안내</b>
                    <p>{payment.reason}</p>
                  </div>
                </div>
              )}
              <h4>금액 계산 근거</h4>
              <div className="detail-list">
                <p>
                  <span>거래 금액</span>
                  <b className="amount-value">
                    {money(
                      payment?.recipient === "한강분식"
                        ? 111111
                        : payment?.recipient === "봄날식당"
                          ? 88889
                          : 200000,
                    )}
                  </b>
                </p>
                <p>
                  <span>플랫폼 수수료</span>
                  <b className="amount-value">
                    −{" "}
                    {money(
                      payment?.recipient === "한강분식"
                        ? 11111
                        : payment?.recipient === "봄날식당"
                          ? 8889
                          : 20000,
                    )}
                  </b>
                </p>
                <p>
                  <span>적용 규칙</span>
                  <b>배달 v1.0</b>
                </p>
                <p>
                  <span>지급 계좌</span>
                  <b>{payment?.account || "우리 1002-***-5501"}</b>
                </p>
              </div>
              <h4>처리 타임라인</h4>
              <Timeline current={payment?.state === "완료" ? 6 : data.approved ? 4 : 3} />
              <h4>수행 정보</h4>
              <div className="detail-list">
                <p>
                  <span>계산 수행자</span>
                  <b>정산 운영 시스템</b>
                </p>
                <p>
                  <span>승인자</span>
                  <b>{data.approved ? "이승인 · 기업금융부" : "승인 대기"}</b>
                </p>
                <p>
                  <span>마지막 변경</span>
                  <b>2025. 06. 18. 10:16</b>
                </p>
              </div>
              <div className="notice orange">
                <b>지급 후 취소 안내</b>
                <span>
                  원거래와 원장은 삭제하지 않고 다음 회차 조정 예정으로 은행 검토를 거칩니다.
                </span>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

export default DetailDrawer;
