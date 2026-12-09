/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 오류 표시에서 기존 데이터 조회를 다시 실행하도록 연결합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 입점자의 정산 예정·내역 화면에서 로그인한 입점사 주문의 상태별 건수·금액, 주문별 매출·공제·판매대금 계산 내역과 정산 진행 단계를 실데이터로 보여 줍니다.
 */
import { useState } from "react";
import useLiveData from "../../hooks/useLiveData.js";
import { SETTLEMENT_STATUS, STATUS_ORDER, settlementSteps } from "../../utils/settlementSteps.js";
import {
  Card,
  Chips,
  Empty,
  LiveBadge,
  LoadState,
  Stat,
  Timeline,
  day,
  won,
} from "../../components/dashboard/DashboardParts.jsx";

const POLL = 10000;
const PAGE = 20;
const minus = (value) => (Number(value) ? `− ${won(value)}` : won(0));
/** 공제 합: 플랫폼 수수료 + 판매자 할인 부담 + PG 수수료 부담 */
const deduction = (o) =>
  Number(o.platformFeeAmount ?? 0) + Number(o.discountAmount ?? 0) + Number(o.pgFeeAmount ?? 0);

export default function MerchantSettlements() {
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    `/api/analytics/merchant/settlements?status=${status}&page=${page}&size=${PAGE}`,
    POLL,
  );
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;

  const counts = Object.fromEntries(data.counts.map((c) => [c.status, c]));
  const stat = (key) => counts[key] ?? { count: 0, amount: "0" };
  const lastPage = Math.max(0, Math.ceil(data.total / PAGE) - 1);
  const current = data.items.find((o) => o.itemId === selected) ?? data.items[0];
  const choose = (next) => {
    setStatus(next);
    setPage(0);
    setSelected(null);
  };

  return (
    <div className="dash">
      <div className="dash-stats">
        <Stat
          label="받은 판매대금"
          value={won(stat("PAID").amount)}
          tone="green"
          icon="check"
          note={`${stat("PAID").count.toLocaleString("ko-KR")} 건 지급 완료`}
          onClick={() => choose("PAID")}
        />
        <Stat
          label="받을 예정"
          value={won(stat("DUE").amount)}
          tone="blue"
          icon="calendar"
          note={`${stat("DUE").count.toLocaleString("ko-KR")} 건 · 승인 완료`}
          onClick={() => choose("DUE")}
        />
        <Stat
          label="이용 전"
          value={`${stat("WAITING_USAGE").count.toLocaleString("ko-KR")} 건`}
          tone="orange"
          icon="clock"
          note={`주문 ${won(stat("WAITING_USAGE").amount)}`}
          onClick={() => choose("WAITING_USAGE")}
        />
        <Stat
          label="보류"
          value={`${stat("HELD").count.toLocaleString("ko-KR")} 건`}
          tone="red"
          icon="alert"
          muted={!stat("HELD").count}
          note={stat("HELD").count ? "은행 확인 필요" : "막힌 정산 없음"}
          onClick={() => choose("HELD")}
        />
      </div>

      <div className="dash-row r-2-1">
        <Card
          title="내 정산 내역"
          sub={`${data.merchantName} · 최근 주문 순`}
          action={<LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />}
        >
          <Chips
            items={STATUS_ORDER.map((key) => ({
              key,
              label: key === "ALL" ? "전체" : SETTLEMENT_STATUS[key][0],
              count: stat(key).count,
            }))}
            value={status}
            onChange={choose}
          />
          {data.items.length === 0 ? (
            <Empty tone="gray" title="해당하는 정산이 없습니다" />
          ) : (
            <div className="dash-table-wrap" style={{ marginTop: 12 }}>
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>주문</th>
                    <th>이용일</th>
                    <th className="num">매출</th>
                    <th className="num">공제</th>
                    <th className="num">판매대금</th>
                    <th>지급일</th>
                    <th>상태</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((o) => (
                    <tr
                      key={o.itemId}
                      className={`clickable${current?.itemId === o.itemId ? " sel" : ""}`}
                      onClick={() => setSelected(o.itemId)}
                    >
                      <td>
                        <b className="blue">{o.orderId}</b>
                        <small>주문 {day(o.orderedDate, false)}</small>
                      </td>
                      <td>
                        {o.usedDate ? day(o.usedDate, false) : "-"}
                        <small>
                          {o.status === "WAITING_USAGE"
                            ? "이용 예정"
                            : o.usedDate
                              ? "이용 완료"
                              : ""}
                        </small>
                      </td>
                      <td className="num" data-quantity="true">
                        {won(o.baseAmount ?? o.orderAmount)}
                      </td>
                      <td className="num" data-quantity="true">
                        {o.sellerAmount == null ? "-" : minus(deduction(o))}
                      </td>
                      <td className="num" data-quantity="true">
                        {o.sellerAmount == null ? "-" : <b>{won(o.sellerAmount)}</b>}
                        <small>{o.sellerAmount == null ? "계산 전" : ""}</small>
                      </td>
                      <td>
                        {o.paidDate
                          ? day(o.paidDate, false)
                          : o.payoutDate
                            ? day(o.payoutDate, false)
                            : "-"}
                        <small>{o.paidDate ? "입금됨" : o.payoutDate ? "예정" : ""}</small>
                      </td>
                      <td>
                        <span className={`status status-${SETTLEMENT_STATUS[o.status][1]}`}>
                          {SETTLEMENT_STATUS[o.status][0]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data.total > PAGE && (
            <div className="dash-more">
              <button
                type="button"
                className="dash-btn"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                이전
              </button>
              <span className="dash-muted">
                {page + 1} / {lastPage + 1} · 전체 {data.total.toLocaleString("ko-KR")} 건
              </span>
              <button
                type="button"
                className="dash-btn"
                disabled={page >= lastPage}
                onClick={() => setPage(page + 1)}
              >
                다음
              </button>
            </div>
          )}
        </Card>

        <Card title="왜 이 금액인가요" sub={current ? current.orderId : ""}>
          {!current ? (
            <Empty tone="gray" title="정산을 고르면 계산 내역이 나옵니다" />
          ) : (
            <>
              {current.sellerAmount == null ? (
                <div className="dash-hint blue">
                  아직 정산 계산 전입니다. 주문 금액은 {won(current.orderAmount)}이고, 서비스 이용이
                  끝나면 계약 수수료를 뺀 판매대금이 계산됩니다.
                </div>
              ) : (
                <dl className="stmt-lines">
                  <dt>주문 매출</dt>
                  <dd>{won(current.baseAmount)}</dd>
                  <dt>판매자 할인 부담</dt>
                  <dd>{minus(current.discountAmount)}</dd>
                  <dt>PG 수수료</dt>
                  <dd>{minus(current.pgFeeAmount)}</dd>
                  <dt>플랫폼 수수료</dt>
                  <dd>{minus(current.platformFeeAmount)}</dd>
                  <dt className="total">판매대금 (내 계좌 입금액)</dt>
                  <dd className="total">{won(current.sellerAmount)}</dd>
                </dl>
              )}
              <h4 className="stmt-sub">진행 단계</h4>
              <Timeline items={settlementSteps(current)} />
              {current.status === "HELD" && (
                <div className="dash-hint">
                  <b>보류 사유</b> {current.reason}. 문의·이의제기에서 은행에 확인을 요청할 수
                  있습니다.
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
