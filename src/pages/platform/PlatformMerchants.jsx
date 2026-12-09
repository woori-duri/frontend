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
 * 기능: 플랫폼 운영자의 입점사 관리 화면에서 로그인한 플랫폼 소속 입점사의 계좌 확인 여부, 승인 계약 조건, 정산 현황을 실데이터로 보여 주고 고른 입점사의 상세를 펼칩니다.
 */
import { useState } from "react";
import useLiveData from "../../hooks/useLiveData.js";
import {
  Card,
  Empty,
  LiveBadge,
  LoadState,
  count,
  day,
  won,
} from "../../components/dashboard/DashboardParts.jsx";

const POLL = 10000;
const CONTRACT = {
  APPROVED: ["승인", "green"],
  IN_REVIEW: ["심사 중", "orange"],
  REJECTED: ["반려", "red"],
  DRAFT: ["초안", "blue"],
};

export default function PlatformMerchants({ navigate }) {
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    "/api/analytics/platform/merchants",
    POLL,
  );
  const [selected, setSelected] = useState(null);
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;
  const current = data.merchants.find((m) => m.merchantId === selected) ?? data.merchants[0];

  return (
    <div className="dash">
      <Card
        title={`${data.platformName} 입점사`}
        sub={`${data.merchants.length} 곳 · 로그인한 플랫폼 소속만 표시`}
        action={<LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />}
      >
        {data.merchants.length === 0 ? (
          <Empty tone="gray" title="등록된 입점사가 없습니다" />
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>입점사</th>
                  <th>정산 계좌</th>
                  <th>정산 조건</th>
                  <th className="num">받은 금액</th>
                  <th className="num">지급일 대기</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {data.merchants.map((m) => (
                  <tr
                    key={m.merchantId}
                    className={`clickable${current?.merchantId === m.merchantId ? " sel" : ""}`}
                    onClick={() => setSelected(m.merchantId)}
                  >
                    <td>
                      <b>{m.name}</b>
                      <small>{m.code}</small>
                    </td>
                    <td>
                      {m.bankName ?? "-"}
                      <small className={m.accountVerified ? "green" : "red"}>
                        {m.accountVerified ? "계좌 확인됨" : "계좌 확인 필요"}
                      </small>
                    </td>
                    <td data-quantity="true">
                      수수료 {m.feeRate ?? "-"}
                      <small>{m.payoutRule ?? "승인된 계약 없음"}</small>
                    </td>
                    <td className="num" data-quantity="true">
                      <b>{won(m.paidAmount)}</b>
                      <small>{m.paidCount.toLocaleString("ko-KR")} 건</small>
                    </td>
                    <td className="num" data-quantity="true">
                      {won(m.dueAmount)}
                      <small>
                        {m.dueCount} 건 · 다음 {m.nextDate ? day(m.nextDate) : "-"}
                      </small>
                    </td>
                    <td data-quantity="true">
                      <span
                        className={`status status-${m.held ? "red" : m.status === "ACTIVE" ? "green" : "orange"}`}
                      >
                        {m.held
                          ? `보류 ${m.held} 건`
                          : m.status === "ACTIVE"
                            ? "정상"
                            : "거래 정지"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {current && (
        <div className="dash-row r-1-1" style={{ marginTop: 16 }}>
          <Card title={`${current.name} 상세`} sub={current.code}>
            <dl className="dash-kv">
              <dt>거래 상태</dt>
              <dd>{current.status === "ACTIVE" ? "정상 거래" : "거래 정지"}</dd>
              <dt>정산 계좌</dt>
              <dd>
                {current.bankName ?? "-"} · {current.accountVerified ? "확인됨" : "확인 필요"}
              </dd>
              <dt>계약 버전</dt>
              <dd>{current.contractVersion ?? "-"}</dd>
              <dt>계약 상태</dt>
              <dd>
                {current.contractStatus ? (
                  <span
                    className={`status status-${(CONTRACT[current.contractStatus] ?? ["", "blue"])[1]}`}
                  >
                    {(CONTRACT[current.contractStatus] ?? [current.contractStatus])[0]}
                  </span>
                ) : (
                  "계약 없음"
                )}
              </dd>
              <dt>플랫폼 수수료</dt>
              <dd>{current.feeRate ?? "-"}</dd>
              <dt>지급 규칙</dt>
              <dd>{current.payoutRule ?? "-"}</dd>
            </dl>
            <div className="dash-hint blue">
              계좌번호는 보안을 위해 화면에 표시하지 않습니다. 계약 조건 변경은 은행 심사를 거쳐
              반영됩니다.
            </div>
          </Card>
          <Card title="정산 현황" sub="전체 기간 · 지금 상태">
            <ul className="dash-flow">
              <li>
                <span className="n">1</span>
                <span>
                  서비스 이용 대기<small>탑승 전이라 지급일 미정</small>
                </span>
                <span className="c orange">{count(current.waitingUsage)}</span>
              </li>
              <li>
                <span className="n">2</span>
                <span>
                  지급일 대기
                  <small>승인 완료 · 다음 {current.nextDate ? day(current.nextDate) : "-"}</small>
                </span>
                <span className="c blue">{count(current.dueCount)}</span>
              </li>
              <li>
                <span className="n">3</span>
                <span>
                  지급 완료<small>{won(current.paidAmount)}</small>
                </span>
                <span className="c green">{count(current.paidCount)}</span>
              </li>
              <li>
                <span className="n">!</span>
                <span>
                  보류<small>은행 확인이 필요한 건</small>
                </span>
                <span className="c red">{count(current.held)}</span>
              </li>
            </ul>
            <div className="dash-more">
              <button type="button" className="dash-btn" onClick={() => navigate("정산 명세")}>
                정산 명세 보기 ›
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
