/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 플랫폼 거래 상세 목록의 주문 금액과 수수료에 숫자 정렬을 적용합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 오류 표시에서 기존 데이터 조회를 다시 실행하도록 연결합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 플랫폼 운영자의 거래·정산 화면에서 로그인한 플랫폼 소속 주문의 상태별 건수·금액, 플랫폼 수수료 수입, 주문별 정산 진행(주문→이용 완료→승인→지급)을 실데이터로 보여 줍니다.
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
const STATUS = SETTLEMENT_STATUS;
const CHIP_ORDER = STATUS_ORDER;

export default function PlatformTransactions({ navigate }) {
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    `/api/analytics/platform/transactions?status=${status}&page=${page}&size=${PAGE}`,
    POLL,
  );
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;

  const counts = Object.fromEntries(data.counts.map((c) => [c.status, c]));
  const lastPage = Math.max(0, Math.ceil(data.total / PAGE) - 1);
  const current = data.items.find((o) => o.itemId === selected) ?? data.items[0];
  const choose = (next) => {
    setStatus(next);
    setPage(0);
    setSelected(null);
  };
  const stat = (key) => counts[key] ?? { count: 0, amount: "0", platformFee: "0" };

  return (
    <div className="dash">
      <div className="dash-stats five">
        <Stat
          label="플랫폼 수수료 수입"
          value={won(stat("PAID").platformFee)}
          tone="blue"
          icon="layers"
          note={`받을 예정 ${won(stat("DUE").platformFee)}`}
          onClick={() => choose("PAID")}
        />
        <Stat
          label="입점사 지급 완료"
          value={won(stat("PAID").amount)}
          tone="green"
          icon="check"
          note={`${stat("PAID").count.toLocaleString("ko-KR")} 건`}
          onClick={() => choose("PAID")}
        />
        <Stat
          label="지급일 대기"
          value={won(stat("DUE").amount)}
          tone="blue"
          icon="calendar"
          note={`${stat("DUE").count.toLocaleString("ko-KR")} 건 · 계산 중 ${stat("PENDING").count.toLocaleString("ko-KR")} 건`}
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
          note={`은행 확인 필요 · ${won(stat("HELD").amount)}`}
          onClick={() => choose("HELD")}
        />
      </div>

      <div className="dash-row r-2-1">
        <Card
          title={`${data.platformName} 거래`}
          sub="최근 주문 순 · 로그인한 플랫폼 소속만"
          action={<LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />}
        >
          <Chips
            items={CHIP_ORDER.map((key) => ({
              key,
              label: key === "ALL" ? "전체" : STATUS[key][0],
              count: stat(key).count,
            }))}
            value={status}
            onChange={choose}
          />
          {data.items.length === 0 ? (
            <Empty tone="gray" title="해당하는 거래가 없습니다" />
          ) : (
            <div className="dash-table-wrap" style={{ marginTop: 12 }}>
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>주문 / 입점사</th>
                    <th>주문일</th>
                    <th>이용일</th>
                    <th className="num">판매대금</th>
                    <th className="num">플랫폼 수수료</th>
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
                        <small>{o.merchantName}</small>
                      </td>
                      <td>{day(o.orderedDate, false)}</td>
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
                        <b>{won(o.amount)}</b>
                        <small>{o.amountIsOrder ? "주문 금액 (정산 전)" : "입점사 몫"}</small>
                      </td>
                      <td className="num" data-quantity="true">
                        {o.platformFee == null ? "-" : <b className="blue">{won(o.platformFee)}</b>}
                        <small>
                          {o.platformFee == null
                            ? "계산 전"
                            : o.status === "PAID"
                              ? "입금 완료"
                              : "받을 예정"}
                        </small>
                      </td>
                      <td>
                        {o.paidDate
                          ? day(o.paidDate, false)
                          : o.payoutDate
                            ? day(o.payoutDate, false)
                            : "-"}
                        <small>{o.paidDate ? "지급됨" : o.payoutDate ? "예정" : ""}</small>
                      </td>
                      <td>
                        <span className={`status status-${STATUS[o.status][1]}`}>
                          {STATUS[o.status][0]}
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

        <Card title="정산 진행" sub={current ? current.orderId : ""}>
          {!current ? (
            <Empty tone="gray" title="거래를 고르면 진행 단계가 나옵니다" />
          ) : (
            <>
              <dl className="dash-kv">
                <dt>입점사</dt>
                <dd>{current.merchantName}</dd>
                <dt>{current.amountIsOrder ? "주문 금액" : "입점사 판매대금"}</dt>
                <dd className="amount-value">{won(current.amount)}</dd>
                <dt>플랫폼 수수료</dt>
                <dd className="amount-value">
                  {current.platformFee == null
                    ? "정산 계산 후 확정"
                    : `${won(current.platformFee)} (${current.status === "PAID" ? "플랫폼 계좌 입금 완료" : "받을 예정"})`}
                </dd>
              </dl>
              <Timeline items={settlementSteps(current)} />
              {current.status === "HELD" && (
                <div className="dash-hint">
                  <b>보류 사유</b> {current.reason}. 필요한 자료는 문의·보완 요청에서 은행에 보낼 수
                  있습니다.
                </div>
              )}
              {current.amountIsOrder && current.status !== "HELD" && (
                <div className="dash-hint blue">
                  정산 계산 전이라 주문 금액으로 표시합니다. 계산이 끝나면 수수료를 뺀 판매대금으로
                  바뀝니다.
                </div>
              )}
              <div className="dash-more">
                <button type="button" className="dash-btn" onClick={() => navigate("정산 명세")}>
                  정산 명세 보기 ›
                </button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
