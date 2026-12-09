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
 * 기능: 입점자 대시보드에서 로그인한 입점사의 다음 지급, 받은 금액, 이용 전·보류 건, 지급 달력, 정산 진행 단계, 정산 내역을 실시간으로 보여 줍니다.
 */
import useLiveData from "../../hooks/useLiveData.js";
import {
  Card,
  DashHead,
  DIcon,
  Empty,
  LinkText,
  LiveBadge,
  LoadState,
  Notice,
  Stat,
  count,
  day,
  won,
} from "../../components/dashboard/DashboardParts.jsx";

const POLL = 5000;
const STATUS = {
  PAID: ["지급 완료", "green"],
  DUE: ["지급일 대기", "blue"],
  WAITING_USAGE: ["이용 전", "orange"],
  HELD: ["보류", "red"],
  PENDING: ["계산 중", "blue"],
};
const WEEK = ["월", "화", "수", "목", "금", "토", "일"];

export default function MerchantLiveDashboard({ navigate }) {
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    "/api/analytics/dashboard/merchant",
    POLL,
  );
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;
  const s = data.summary;
  const pending = s.totalItems - s.paidCount - s.dueCount - s.waitingUsage - s.held;

  return (
    <div className="dash">
      <DashHead
        title="내 정산 대시보드"
        badge={data.merchantName}
        tone="green"
        desc="언제 얼마가 들어오는지, 막힌 건이 있는지 확인합니다."
      >
        <LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />
        <span>
          기준 <b>{data.businessDate ? day(data.businessDate) : "-"}</b> 은행 처리 완료분
        </span>
      </DashHead>
      <Notice tone="green" icon="users">
        현재 입점사 <b>{data.merchantName}</b> · 내 정산 정보만 표시됩니다.
      </Notice>

      <div className="dash-stats">
        <Stat
          label={`다음 지급${s.nextDate ? ` · ${day(s.nextDate)}` : ""}`}
          value={s.nextDate ? won(s.nextAmount) : "-"}
          tone="blue"
          icon="calendar"
          note={s.nextDate ? `${s.nextCount} 건 · 등록 계좌로 입금` : "지급일을 기다리는 건 없음"}
          onClick={() => navigate("정산 예정·내역")}
        />
        <Stat
          label="받은 금액"
          value={won(s.paidAmount)}
          tone="green"
          icon="check"
          note={`${s.paidCount.toLocaleString("ko-KR")} 건 · 마지막 입금 ${s.lastPaidDate ? day(s.lastPaidDate) : "-"}`}
          onClick={() => navigate("정산 명세서")}
        />
        <Stat
          label="서비스 이용 전"
          value={count(s.waitingUsage)}
          tone="orange"
          icon="clock"
          muted={!s.waitingUsage}
          note="이용(탑승) 완료 후 지급일이 정해짐"
          onClick={() => navigate("정산 예정·내역")}
        />
        <Stat
          label="확인 필요"
          value={count(s.held)}
          tone="red"
          icon="shield"
          muted={!s.held}
          note={s.held ? "보류된 정산이 있습니다" : "보류된 정산 없음"}
          onClick={() => navigate("지급 계좌")}
        />
      </div>

      <div className="dash-row r-3-2">
        <Card title="지급 일정" sub="입금일과 금액 · 지급일 대기는 승인 완료 건">
          <Calendar data={data} />
          <div className="dash-foot">
            <DIcon name="bell" size={14} />
            토·일은 은행이 송금하지 않아 지급일이 다음 영업일로 정해집니다.
          </div>
        </Card>
        <Card title="내 정산이 지금 어디에 있나" sub="건수 기준">
          <ul className="dash-flow">
            <li>
              <span className="n">1</span>
              <span>
                정산 접수<small>은행이 받은 내 주문 정산 전체</small>
              </span>
              <span className="c">{s.totalItems}</span>
            </li>
            <li>
              <span className="n">2</span>
              <span>
                서비스 이용 대기<small>이용(탑승) 전이라 지급일 미정</small>
              </span>
              <span className="c orange">{s.waitingUsage}</span>
            </li>
            <li>
              <span className="n">3</span>
              <span>
                지급일 대기<small>이용 완료 · 승인 완료 · 지급일 기다리는 중</small>
              </span>
              <span className="c blue">{s.dueCount}</span>
            </li>
            <li>
              <span className="n">4</span>
              <span>
                내 계좌 입금<small>은행이 지급 완료</small>
              </span>
              <span className="c green">{s.paidCount}</span>
            </li>
            {s.held + pending > 0 && (
              <li>
                <span className="n">!</span>
                <span>
                  보류 · 확인 중<small>은행 확인이 필요한 건</small>
                </span>
                <span className="c red">{s.held + pending}</span>
              </li>
            )}
          </ul>
          <div className="dash-hint blue">
            서비스 이용이 끝나면 계약된 일수 뒤에 은행이 등록 계좌로 보냅니다. 지급일이 토·일이면
            다음 영업일에 들어옵니다.
          </div>
        </Card>
      </div>

      <Card
        title="정산 내역"
        sub="최근 결제 순"
        action={<LinkText onClick={() => navigate("정산 예정·내역")}>전체 보기</LinkText>}
      >
        {data.orders.length === 0 ? (
          <Empty tone="gray" title="정산 내역이 없습니다" />
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>주문</th>
                  <th>결제일</th>
                  <th>이용(탑승)</th>
                  <th className="num">정산액</th>
                  <th>지급일</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.itemId}>
                    <td>
                      <b className="blue">{o.orderId}</b>
                    </td>
                    <td>{day(o.orderedDate, false)}</td>
                    <td>
                      {o.usedDate
                        ? `${day(o.usedDate, false)}${o.status === "WAITING_USAGE" ? " 이용 예정" : ""}`
                        : "-"}
                    </td>
                    <td className="num" data-quantity="true">
                      <b>{won(o.amount)}</b>
                      {o.amountIsOrder && <small>거래 금액 (정산액 계산 전)</small>}
                    </td>
                    <td>
                      {o.paidDate
                        ? `${day(o.paidDate)} 입금`
                        : o.payoutDate
                          ? day(o.payoutDate)
                          : o.status === "WAITING_USAGE"
                            ? "이용 완료 후 확정"
                            : "-"}
                    </td>
                    <td>
                      <span className={`status status-${STATUS[o.status][1]}`}>
                        {STATUS[o.status][0]}
                      </span>
                      {o.reason && <small className="red">{o.reason}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

/** 업무일이 속한 달의 첫 주부터 마지막 지급일이 있는 주까지 월요일 시작 달력으로 그립니다. */
function Calendar({ data }) {
  const base = data.businessDate ?? data.days.at(-1)?.date;
  if (!base) return null;
  const paid = Object.fromEntries(data.days.filter((d) => d.paidCount).map((d) => [d.date, d]));
  const due = Object.fromEntries(data.upcoming.map((u) => [u.date, u]));
  const first = new Date(`${base.slice(0, 8)}01T12:00:00Z`);
  const lastNeeded = [base, ...Object.keys(due), ...Object.keys(paid)].sort().at(-1);
  const start = new Date(first);
  start.setUTCDate(first.getUTCDate() - ((first.getUTCDay() + 6) % 7));
  const cells = [];
  for (let d = new Date(start); ; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    cells.push(iso);
    if (cells.length % 7 === 0 && iso >= lastNeeded) break;
    if (cells.length > 42) break;
  }
  const month = base.slice(0, 7);
  return (
    <div className="dash-cal">
      {WEEK.map((w) => (
        <div key={w} className="h">
          {w}
        </div>
      ))}
      {cells.map((iso, i) => {
        const p = paid[iso];
        const u = due[iso];
        const weekend = i % 7 >= 5;
        const cls = [
          iso.slice(0, 7) !== month ? "off" : "",
          p ? "paid" : u ? "plan" : "",
          iso === base ? "today" : "",
          weekend ? "wkd" : "",
        ].join(" ");
        return (
          <div key={iso} className={`d ${cls}`}>
            <b>
              {Number(iso.slice(5, 7))}/{Number(iso.slice(8, 10))}
            </b>
            {iso === base && <small className="blue">기준일</small>}
            {p && (
              <>
                <em>{won(p.paidAmount)}</em>
                <span className="status status-green">입금 {p.paidCount} 건</span>
              </>
            )}
            {!p && u && (
              <>
                <em>{won(u.amount)}</em>
                <span className="status status-blue">대기 {u.count} 건</span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
