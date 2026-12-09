/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 상단 정산 알림과 업무일을 분리하고 업무 보류 막대를 보류 항목 최대값 기준으로 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 선택한 정산 건의 상세 금액을 고정폭 숫자로 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 대시보드의 실제 보류·지연 집계와 문제 목록을 강조합니다.
 */
import { issueAttention } from "../../../../utils/bankAttention.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 오류 표시에서 기존 데이터 조회를 다시 실행하도록 연결합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 정산 담당 대시보드에서 업무일 지급·환불 결과, 날짜별 흐름, 쌓여 있는 건(정상 대기·업무 보류·처리 지연), 확인할 건과 처리 이력, 입점자·플랫폼 문의함을 실시간으로 보여 줍니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 정산 상태와 문의를 업무 알림 그룹으로 묶고 날짜별 흐름의 여백을 구분합니다.
 */
import { useEffect, useMemo, useState } from "react";
import useLiveData from "../../../../hooks/useLiveData.js";
import {
  BarChart,
  BarRow,
  Card,
  Chips,
  DashHead,
  DayStrip,
  DIcon,
  Empty,
  LinkText,
  LiveBadge,
  LoadState,
  Notice,
  Stat,
  Timeline,
  count,
  day,
  kstTime,
  shortDay,
  won,
} from "../../../../components/dashboard/DashboardParts.jsx";
import InquiryInbox from "./InquiryInbox.jsx";

const POLL = 3000;
const WAITING = [
  ["SERVICE_NOT_COMPLETED", "서비스 이용 전"],
  ["PAYOUT_WAITING", "지급일 대기"],
  ["REFUND_REQUESTED", "환불 대기"],
];
const HOLD = [
  ["CONTRACT_NOT_FOUND", "승인 계약 미확인"],
  ["ACCOUNT_INVALID", "계좌 오류"],
  ["PARTICIPANT_INACTIVE", "거래 정지 업체"],
  ["TRADE_MISMATCH", "대사 불일치"],
];
/** 정산 운영 화면의 문제 유형 목록을 이 유형으로 열어 달라는 표시. 정산 운영(IssueBoard)이 한 번 읽고 지웁니다. */
export const FOCUS_KEY = "operations.focusIssue";

export default function SettlementDashboard({ navigate }) {
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    "/api/analytics/dashboard/settlement",
    POLL,
  );
  const counts = useMemo(
    () => Object.fromEntries((data?.counts ?? []).map((c) => [c.type, c.count])),
    [data],
  );
  const heldTotal = HOLD.reduce((sum, [type]) => sum + (counts[type] ?? 0), 0);
  const topHold = HOLD.map(([type, label]) => [type, label, counts[type] ?? 0]).sort(
    (a, b) => b[2] - a[2],
  )[0];
  const [type, setType] = useState(null);
  const listType = type ?? (topHold?.[2] ? topHold[0] : "PAYOUT_WAITING");

  const openOperations = (focus) => {
    if (focus) sessionStorage.setItem(FOCUS_KEY, focus);
    navigate("정산 운영");
  };

  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;

  const days = data.days;
  const running = days.find((d) => d.state === "RUNNING");
  const focus = running ?? days.find((d) => d.date === data.businessDate);
  const lastDone = days.reduce(
    (last, d, i) => (d.state === "DONE" || d.state === "RUNNING" ? i : last),
    -1,
  );
  const waitingTotal = WAITING.reduce((sum, [t]) => sum + (counts[t] ?? 0), 0);
  const holdMax = Math.max(...HOLD.map(([t]) => counts[t] ?? 0), 1);
  const groupMax = Math.max(
    ...HOLD.map(([t]) => counts[t] ?? 0),
    ...WAITING.map(([t]) => counts[t] ?? 0),
    1,
  );

  return (
    <div className="dash">
      <DashHead
        title="대시보드"
        badge="정산 담당"
        desc="업무일 지급·환불 결과와, 확인이 필요한 정산 건을 봅니다."
      >
        <LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />
        <span>
          업무일 <b>{data.businessDate ? day(data.businessDate) : "처리 전"}</b>
          {running ? ` · ${day(running.date)} 진행 중 (${running.stepsDone}/4)` : ""}
        </span>
      </DashHead>

      <div className="bank-dashboard-notifications">
        {heldTotal + data.delayed > 0 ? (
          <Notice tone="orange" icon="alert">
            <span className="dashboard-notice-summary">
              <b>확인이 필요한 정산 {count(heldTotal + data.delayed)}</b>
              {topHold?.[2] > 0 && (
                <small>
                  주요 확인 항목: {topHold[1]} {topHold[2].toLocaleString("ko-KR")}건
                </small>
              )}
            </span>
            <span className="dashboard-notice-counts">
              <span>
                업무 보류 <strong>{heldTotal.toLocaleString("ko-KR")}</strong>
              </span>
              <span>
                처리 지연 <strong>{data.delayed}</strong>
              </span>
              <span>
                송금 확인 중 <strong>{data.transferPending}</strong>
              </span>
            </span>
          </Notice>
        ) : (
          <Notice tone="green" icon="check">
            확인이 필요한 정산이 없습니다. 모든 건이 규칙대로 진행 중입니다.
          </Notice>
        )}

        <InquiryInbox />
      </div>

      <div className="dash-stats">
        <Stat
          label={focus ? `${day(focus.date)} 지급${running ? " (진행 중)" : " 완료"}` : "지급 완료"}
          value={count(focus?.paidCount)}
          note={`판매자 지급 ${won(focus?.paidAmount)}`}
          tone="green"
          icon="check"
          onClick={() => openOperations("PAID")}
        />
        <Stat
          label={focus ? `${day(focus.date)} 환불${running ? " (진행 중)" : " 완료"}` : "환불 완료"}
          value={count(focus?.refundCount)}
          note={`고객 환불 ${won(focus?.refundAmount)}`}
          tone="green"
          icon="refund"
          onClick={() => openOperations("REFUND_DONE")}
        />
        <Stat
          label="업무 보류"
          value={count(heldTotal)}
          tone="orange"
          icon="pause"
          muted={!heldTotal}
          note={
            HOLD.filter(([t]) => counts[t])
              .map(([t, l]) => `${l.replace("승인 ", "")} ${counts[t]}`)
              .join(" · ") || "보류 없음"
          }
          onClick={() => openOperations(topHold?.[0])}
        />
        <Stat
          label="처리 지연"
          value={count(data.delayed)}
          tone="red"
          icon="clock"
          muted={!data.delayed}
          note={
            data.delayed
              ? "지급일이 지났는데 안 나간 건"
              : `지급일이 지나 멈춘 건 없음 · 송금 확인 중 ${data.transferPending}`
          }
        />
      </div>

      <div className="dash-row r-2-1">
        <Card
          title="날짜별 처리 흐름"
          className="bank-dashboard-day-flow"
          action={<span className="dash-muted">점 4 개 = 마감 · 수집 · 정산 · 지급</span>}
        >
          <DayStrip days={days} label={(d) => dayNote(d)} />
          <div className="panel-title bank-dashboard-chart-heading">
            <span className="dash-muted">업무일별 판매자 지급 건수</span>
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
          </div>
          <BarChart
            dividerAfter={lastDone >= 0 && lastDone < days.length - 1 ? lastDone : null}
            bars={days.map((d) => {
              const done = d.state === "DONE" || d.state === "RUNNING";
              return {
                key: d.date,
                label: shortDay(d.date),
                value: done ? d.paidCount : d.weekend ? 0 : d.dueCount,
                kind: done ? "done" : "plan",
              };
            })}
          />
          <div className="dash-foot">
            <DIcon name="bell" size={14} />
            지급일 대기는 이미 승인돼 지급일이 정해진 건입니다. 토·일은 은행이 송금하지 않아 다음
            영업일에 나갑니다.
          </div>
        </Card>
        <Card
          title="대기·보류 현황"
          action={<span className="dash-muted">전체 기간 · 지금 상태</span>}
        >
          <div className="dash-group">
            <h4>
              <span>
                <span className="status status-orange">정상 대기</span> 기다리면 진행됨
              </span>
              <small>{count(waitingTotal)}</small>
            </h4>
            {WAITING.map(([t, l]) => (
              <BarRow
                key={t}
                label={l}
                value={counts[t] ?? 0}
                max={groupMax}
                color="#fdba74"
                active={listType === t}
                onClick={() => setType(t)}
              />
            ))}
          </div>
          <div className="dash-group" data-work-attention={heldTotal > 0 ? "warning" : undefined}>
            <h4>
              <span>
                <span className="status status-red">업무 보류</span> 담당자 조치 필요
              </span>
              <small>{count(heldTotal)}</small>
            </h4>
            {HOLD.map(([t, l]) => (
              <BarRow
                key={t}
                label={l}
                value={counts[t] ?? 0}
                max={holdMax}
                color="#fb7185"
                active={listType === t}
                onClick={() => setType(t)}
              />
            ))}
          </div>
          <div
            className="dash-group"
            data-work-attention={data.delayed + data.transferPending > 0 ? "warning" : undefined}
            style={{ margin: 0 }}
          >
            <h4>
              <span>
                <span className="status status-purple">처리 지연</span> 시스템 확인 필요
              </span>
              <small>{count(data.delayed + data.transferPending)}</small>
            </h4>
            {data.delayed + data.transferPending === 0 ? (
              <div className="dash-zero">
                <DIcon name="check" size={16} />
                지급일이 지났는데 멈춘 건, 송금 결과를 기다리는 건이 없습니다.
              </div>
            ) : (
              <>
                <BarRow label="지급일 지남" value={data.delayed} max={groupMax} color="#a78bfa" />
                <BarRow
                  label="송금 확인 중"
                  value={data.transferPending}
                  max={groupMax}
                  color="#a78bfa"
                />
              </>
            )}
          </div>
        </Card>
      </div>

      <IssueSection
        type={listType}
        setType={setType}
        counts={counts}
        openOperations={openOperations}
      />
    </div>
  );
}

function dayNote(d) {
  if (d.state === "DONE")
    return d.weekend ? "주말 · 송금 없음" : `지급 ${d.paidCount.toLocaleString("ko-KR")}`;
  if (d.state === "RUNNING") return `진행 중 · 지급 ${d.paidCount.toLocaleString("ko-KR")}`;
  if (d.weekend) return "주말 · 송금 없음";
  const due = d.dueCount ? `대기 ${d.dueCount}` : "-";
  return d.state === "NEXT" ? `다음 처리 · ${due}` : due;
}

/** 서버 사유는 "코드: 설명" 형태라 화면에는 설명만 보여 줍니다. */
const reasonText = (reason) => (reason ?? "").replace(/^[A-Z_]+:\s*/, "") || "-";

const CHIP_TYPES = [
  ...HOLD,
  ["PAYOUT_WAITING", "지급일 대기"],
  ["SERVICE_NOT_COMPLETED", "서비스 이용 전"],
];
const STATUS_OF = {
  PAYOUT_WAITING: ["대기", "blue"],
  SERVICE_NOT_COMPLETED: ["이용 전", "orange"],
};

function IssueSection({ type, setType, counts, openOperations }) {
  const list = useLiveData(`/api/settlements/operations/issues/${type}?page=0&size=6`, 5000);
  const rows = list.data?.type === type ? list.data.items : [];
  const [selected, setSelected] = useState(null);
  useEffect(() => setSelected(null), [type]);
  const current = rows.find((r) => r.reference === selected) ?? rows[0];
  const itemId = current?.reference?.startsWith("항목 ") ? current.reference.slice(3) : null;
  const history = useLiveData(
    itemId ? `/api/settlements/operations/items/${itemId}/history` : null,
    5000,
  );
  const [label, tone] = STATUS_OF[type] ?? ["보류", "orange"];

  return (
    <div className="dash-row r-2-1">
      <Card title="확인할 정산 건">
        <div style={{ marginBottom: 12 }}>
          <Chips
            value={type}
            onChange={setType}
            items={CHIP_TYPES.map(([t, l]) => ({ key: t, label: l, count: counts[t] ?? 0 }))}
          />
        </div>
        {rows.length === 0 ? (
          <Empty title="이 유형에 해당하는 건이 없습니다" />
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>대상</th>
                  <th>플랫폼 / 판매자</th>
                  <th>사유</th>
                  <th className="num">금액</th>
                  <th>지급 예정일</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.reference}
                    className={`clickable${current?.reference === r.reference ? " sel" : ""}`}
                    onClick={() => setSelected(r.reference)}
                  >
                    <td>
                      <b>{r.reference}</b>
                    </td>
                    <td>
                      {r.platformName ?? "-"}
                      <small>{r.merchantName ?? r.orderId}</small>
                    </td>
                    <td className="wrap">{reasonText(r.reason)}</td>
                    <td className="num" data-quantity="true">
                      {won(r.amount)}
                    </td>
                    <td>{r.scheduledPayoutDate ? day(r.scheduledPayoutDate) : "-"}</td>
                    <td>
                      <span className={`status status-${tone}`}>{label}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="dash-more">
          <button type="button" className="dash-btn" onClick={() => openOperations(type)}>
            정산 운영에서 전체 보기 ({(list.data?.total ?? 0).toLocaleString("ko-KR")} 건) ›
          </button>
        </div>
      </Card>
      <Card
        title="선택 건 처리 이력"
        sub={current?.reference}
        action={<LinkText onClick={() => openOperations(type)}>정산 운영</LinkText>}
      >
        {!current ? (
          <Empty tone="gray" title="왼쪽 목록에서 건을 고르세요" />
        ) : (
          <>
            <dl className="dash-kv">
              <dt>플랫폼 / 판매자</dt>
              <dd>
                {current.platformName ?? "-"} / {current.merchantName ?? "-"}
              </dd>
              <dt>주문</dt>
              <dd>{current.orderId ?? "-"}</dd>
              <dt>금액</dt>
              <dd className="amount-value">{won(current.amount)}</dd>
              <dt>지급 예정일</dt>
              <dd>{current.scheduledPayoutDate ? day(current.scheduledPayoutDate) : "-"}</dd>
            </dl>
            {itemId ? (
              <Timeline
                items={(history.data?.events ?? []).map((e) => ({ ...e, time: kstTime(e.at) }))}
              />
            ) : (
              <div className="dash-zero">
                거래 대사 건은 정산 항목이 만들어지기 전 단계라 이력이 없습니다.
              </div>
            )}
            <div className="dash-hint">{reasonText(current.reason)}</div>
          </>
        )}
      </Card>
    </div>
  );
}
