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
 * 기능: 플랫폼 운영자 대시보드에서 로그인한 플랫폼 소속 입점사의 거래·지급 완료·지급일 대기·보류와 날짜별 지급, 입점사별 현황을 실시간으로 보여 줍니다.
 */
import useLiveData from "../../hooks/useLiveData.js";
import {
  BarChart,
  Card,
  DashHead,
  DayStrip,
  DIcon,
  Empty,
  LinkText,
  LiveBadge,
  LoadState,
  Notice,
  Stat,
  count,
  day,
  shortDay,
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
const millions = (v) => `${(Number(v ?? 0) / 1000000).toFixed(1)}백만`;

export default function PlatformLiveDashboard({ navigate }) {
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    "/api/analytics/dashboard/platform",
    POLL,
  );
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;
  const s = data.summary;
  const days = data.days;
  const lastDone = days.reduce(
    (last, d, i) => (d.state === "DONE" || d.state === "RUNNING" ? i : last),
    -1,
  );
  const month = data.businessDate ? `${Number(data.businessDate.slice(5, 7))}월` : "이번 달";

  return (
    <div className="dash">
      <DashHead
        title="대시보드"
        badge={data.platformName}
        tone="purple"
        desc="우리 입점사들의 거래, 지급일 대기, 지급 결과를 확인합니다."
      >
        <LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />
        <span>
          기준 <b>{data.businessDate ? day(data.businessDate) : "-"}</b> 은행 처리 완료분
        </span>
      </DashHead>
      <Notice tone="blue" icon="shield">
        <b>{data.platformName} 소속 데이터만 표시됩니다.</b> 다른 플랫폼 정보는 조회할 수 없습니다.
      </Notice>

      <div className="dash-stats">
        <Stat
          label={`${month} 거래 (취소 제외)`}
          value={won(s.monthOrderAmount)}
          tone="blue"
          icon="chart"
          note={`주문 ${s.monthOrderCount} 건 · 이용 완료 ${s.monthUsedCount} 건`}
          onClick={() => navigate("거래·정산")}
        />
        <Stat
          label="입점사 지급 완료"
          value={won(s.paidAmount)}
          tone="green"
          icon="check"
          note={`${s.paidCount.toLocaleString("ko-KR")} 건 · 마지막 지급 ${s.lastPaidDate ? day(s.lastPaidDate) : "-"}`}
          onClick={() => navigate("정산 명세")}
        />
        <Stat
          label="지급일 대기 (승인 완료)"
          value={won(s.dueAmount)}
          tone="blue"
          icon="calendar"
          note={`${s.dueCount} 건 · 다음 지급일 ${s.nextDate ? day(s.nextDate) : "-"}`}
          onClick={() => navigate("거래·정산")}
        />
        <Stat
          label="확인 필요"
          value={count(s.held)}
          tone="red"
          icon="alert"
          muted={!s.held}
          note={`서비스 이용 전 ${s.waitingUsage} 건은 탑승 후 진행`}
          onClick={() => navigate("입점사 관리")}
        />
      </div>

      <div className="dash-row r-2-1">
        <Card
          title="날짜별 입점사 지급"
          sub="(원)"
          action={
            <span className="dash-legend">
              <span>
                <i style={{ background: "#0067ac" }} />
                지급 완료
              </span>
              <span>
                <i style={{ background: "#bfd8f2" }} />
                지급일 대기(승인 완료)
              </span>
            </span>
          }
        >
          <DayStrip
            days={days}
            label={(d) =>
              d.pgCount
                ? `PG ${millions(d.pgAmount)}`
                : d.weekend && d.state !== "DONE"
                  ? "주말"
                  : "PG -"
            }
          />
          <BarChart
            unit="원"
            dividerAfter={lastDone >= 0 && lastDone < days.length - 1 ? lastDone : null}
            bars={days.map((d) => {
              const done = d.state === "DONE" || d.state === "RUNNING";
              return {
                key: d.date,
                label: shortDay(d.date),
                value: Number(done ? d.paidAmount : d.dueAmount),
                kind: done ? "done" : "plan",
              };
            })}
          />
          <div className="dash-foot">
            <DIcon name="bell" size={14} />
            날짜 칸의 PG는 그날 고객이 결제한 금액입니다. 지급은 탑승(서비스 이용) 완료 후 계약
            일수가 지나 은행이 보내므로 결제일과 다릅니다.
          </div>
        </Card>
        <Card
          title="입점사별 정산 현황"
          action={<LinkText onClick={() => navigate("입점사 관리")}>입점사 관리</LinkText>}
        >
          <div className="dash-list">
            {data.merchants.map((m) => (
              <div key={m.merchantId} className="dash-li">
                <div>
                  <b>{m.name}</b>{" "}
                  <span
                    className={`status status-${m.held ? "red" : m.status === "ACTIVE" ? "green" : "orange"}`}
                  >
                    {m.held ? `보류 ${m.held} 건` : m.status === "ACTIVE" ? "정상" : "거래 정지"}
                  </span>
                  <small>
                    받은 금액 <b>{won(m.paidAmount)}</b> · {m.paidCount} 건
                  </small>
                  <small>
                    지급일 대기 {m.dueCount} 건 {won(m.dueAmount)} · 다음{" "}
                    {m.nextDate ? day(m.nextDate) : "-"} · 탑승 전 {m.waitingUsage} 건
                  </small>
                </div>
              </div>
            ))}
            <div className="dash-li soft">
              <div>
                <b>고객 환불 완료</b>
                <small>취소 요청 → 은행 승인 → PG 환불 · 전체 기간</small>
              </div>
              <div className="right">
                <b className="green">{count(s.refundCount)}</b>
                <small>{won(s.refundAmount)}</small>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="dash-row r-3-2">
        <Card title="다가오는 지급" sub="지급일 순 · 승인 완료 건">
          {data.upcoming.length === 0 ? (
            <Empty tone="gray" title="지급일을 기다리는 건이 없습니다" />
          ) : (
            <table className="dash-table">
              <thead>
                <tr>
                  <th>지급일</th>
                  <th>입점사</th>
                  <th className="num">건수</th>
                  <th className="num">지급액</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {data.upcoming.map((u) => (
                  <tr key={`${u.date}-${u.merchantName}`}>
                    <td>
                      <b>{day(u.date)}</b>
                    </td>
                    <td>{u.merchantName}</td>
                    <td className="num" data-quantity="true">
                      {u.count} 건
                    </td>
                    <td className="num" data-quantity="true">
                      <b>{won(u.amount)}</b>
                    </td>
                    <td>
                      <span className="status status-blue">지급일 대기</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card title="확인이 필요한 건" sub="보류 · 계좌 확인">
          {data.issues.length === 0 ? (
            <Empty title="확인이 필요한 건이 없습니다">
              입점사 {data.merchants.length} 곳 모두 보류된 정산이 없습니다.
              <br />
              보류가 생기면 사유와 함께 여기에 나옵니다.
            </Empty>
          ) : (
            <table className="dash-table">
              <thead>
                <tr>
                  <th>입점사 / 주문</th>
                  <th>사유</th>
                  <th className="num">금액</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {data.issues.map((o) => (
                  <tr key={o.itemId}>
                    <td>
                      {o.merchantName}
                      <small>{o.orderId}</small>
                    </td>
                    <td className="wrap red">{o.reason}</td>
                    <td className="num" data-quantity="true">
                      {won(o.amount)}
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
          )}
        </Card>
      </div>
    </div>
  );
}
