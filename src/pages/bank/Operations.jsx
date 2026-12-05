/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 정산 운영 화면 맨 위에 날짜별 정산 처리(날짜 선택과 PG 마감·수집·정산·지급 4단계 버튼)를 추가했습니다.
 */
import { useState } from "react";
import DailySettlementSteps from "./components/operations/DailySettlementSteps.jsx";
import { money } from "../../utils/format.js";
import Icon from "../../components/ui/Icon.jsx";
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Panel from "../../components/ui/Panel.jsx";
import Timeline from "../../components/settlement/Timeline.jsx";

function Operations({ data, setDrawer, approvePayments, transfer, resolveIssue, confirmResult }) {
  const [selectedRound, setSelectedRound] = useState(null);
  const rounds = [
    {
      id: "woori-delivery",
      platform: "우리배달",
      industry: "배달",
      round: "2025년 6월 2차",
      amount: 200000,
      fee: 20000,
      payout: 180000,
      recipients: 3,
      status: data.roundState,
      updated: "오늘 10:16",
    },
    {
      id: "sky-travel",
      platform: "하늘여행",
      industry: "여행/항공",
      round: "2025년 6월 1차",
      amount: 4840000,
      fee: 242000,
      payout: 4598000,
      recipients: 12,
      status: "완료",
      updated: "어제 17:42",
    },
    {
      id: "woori-medi",
      platform: "우리메디",
      industry: "의약품",
      round: "2025년 5월 월간",
      amount: 12340000,
      fee: 370200,
      payout: 11969800,
      recipients: 24,
      status: "검토 중",
      updated: "06.17 14:08",
    },
  ];
  const selected = rounds.find((round) => round.id === selectedRound);
  return (
    <>
      <DailySettlementSteps />
      <div className="filter-bar">
        <select>
          <option>업종 전체</option>
          <option>배달</option>
          <option>여행/항공</option>
          <option>의약품</option>
        </select>
        <select
          value={selectedRound || "all"}
          onChange={(e) => setSelectedRound(e.target.value === "all" ? null : e.target.value)}
        >
          <option value="all">플랫폼 전체</option>
          {rounds.map((round) => (
            <option key={round.id} value={round.id}>
              {round.platform}
            </option>
          ))}
        </select>
        <select>
          <option>회차 전체</option>
          <option>2025년 6월 2차</option>
          <option>2025년 6월 1차</option>
          <option>2025년 5월 월간</option>
        </select>
        <select>
          <option>상태 전체</option>
        </select>
        <input type="date" defaultValue="2025-06-18" />
        <Button variant="ghost">조회</Button>
      </div>

      {!selected ? (
        <>
          <div className="stats operations-stats">
            <StatCard label="정산 회차" value="3건" note="선택한 조회 기간" />
            <StatCard label="완료" value="1건" note="하늘여행" tone="green" />
            <StatCard label="진행 중" value="1건" note="우리배달" tone="blue" />
            <StatCard label="확인 필요" value="1건" note="우리메디" tone="orange" />
          </div>
          <Panel title="플랫폼별 정산 현황">
            <div className="notice blue operations-guide">
              <b>조회 방법</b>
              <span>
                먼저 플랫폼별 전체 정산 상태를 확인하고, 행을 선택하면 해당 회차의 수취인별 지급
                상태가 열립니다.
              </span>
            </div>
            <div className="table-wrap operations-table">
              <table>
                <thead>
                  <tr>
                    <th>플랫폼 / 회차</th>
                    <th>업종</th>
                    <th>거래금액</th>
                    <th>수수료</th>
                    <th>지급 합계</th>
                    <th>지급 대상</th>
                    <th>정산 상태</th>
                    <th>최근 갱신</th>
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((round) => (
                    <tr key={round.id} onClick={() => setSelectedRound(round.id)}>
                      <td>
                        <b>{round.platform}</b>
                        <small>{round.round}</small>
                      </td>
                      <td>{round.industry}</td>
                      <td>{money(round.amount)}</td>
                      <td>{money(round.fee)}</td>
                      <td>
                        <b>{money(round.payout)}</b>
                      </td>
                      <td>{round.recipients}건</td>
                      <td>
                        <Status>{round.status}</Status>
                      </td>
                      <td>{round.updated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <Panel>
          <div className="round-head">
            <div>
              <Button variant="text" onClick={() => setSelectedRound(null)}>
                전체 정산 목록
              </Button>
              <div className="eyebrow">
                {selected.platform} · {selected.industry}
              </div>
              <h2>{selected.round} 정산</h2>
              <p>
                적용 규칙 {selected.industry} 승인본 · 지급 대상 {selected.recipients}건
              </p>
            </div>
            <div className="round-total">
              <span>총 거래금액</span>
              <b>{money(selected.amount)}</b>
              <Status>{selected.status}</Status>
            </div>
          </div>
          {selected.id !== "woori-delivery" ? (
            <>
              <Timeline current={selected.status === "완료" ? 6 : 3} />
              <div className="amount-equation">
                <div>
                  <span>총 거래금액</span>
                  <b>{money(selected.amount)}</b>
                </div>
                <i>−</i>
                <div>
                  <span>플랫폼 수수료</span>
                  <b>{money(selected.fee)}</b>
                </div>
                <i>=</i>
                <div>
                  <span>지급 합계</span>
                  <b>{money(selected.payout)}</b>
                </div>
                <em>{selected.status === "완료" ? "정산 완료" : "검토 진행 중"}</em>
              </div>
              <div className="notice blue round-context">
                <b>{selected.platform} 지급 대상</b>
                <span>
                  이 회차에는 {selected.recipients}건의 지급 대상이 연결되어 있습니다. 샘플
                  데이터에서는 플랫폼 단위 상태와 합계만 제공합니다.
                </span>
              </div>
            </>
          ) : (
            <>
              {data.scenario !== "정상 지급" && data.roundState !== "완료" && (
                <div className={`issue-banner ${data.scenario === "응답 단절" ? "blue" : ""}`}>
                  <Icon name="bell" />
                  <div>
                    <b>{data.scenario}</b>
                    <p>
                      {data.payments.find((p) => p.reason)?.reason ||
                        "문제를 확인하고 다음 조치를 진행해 주세요."}
                    </p>
                  </div>
                  {data.scenario === "응답 단절" ? (
                    <Button onClick={confirmResult}>지급 결과 조회</Button>
                  ) : (
                    <Button onClick={resolveIssue}>문제 해결·다시 확인</Button>
                  )}
                </div>
              )}
              <Timeline
                current={
                  data.roundState === "완료"
                    ? 6
                    : data.approved
                      ? 4
                      : data.scenario === "대사 불일치"
                        ? 1
                        : 3
                }
              />
              <div className="amount-equation">
                <div>
                  <span>총 거래금액</span>
                  <b>{money(200000)}</b>
                </div>
                <i>−</i>
                <div>
                  <span>플랫폼 수수료 10%</span>
                  <b>{money(20000)}</b>
                </div>
                <i>=</i>
                <div>
                  <span>입점사 지급 합계</span>
                  <b>{money(180000)}</b>
                </div>
                <em>배분 합계 정상</em>
              </div>
              <div className="section-title-row">
                <div>
                  <h4>우리배달 회차의 수취인별 지급</h4>
                  <p>
                    한강분식과 봄날식당은 별도 플랫폼이 아니라 우리배달 회차에 포함된 지급
                    대상입니다.
                  </p>
                </div>
                <div className="button-row">
                  <Button variant="ghost" onClick={approvePayments}>
                    지급 승인
                  </Button>
                  <Button onClick={transfer}>모의 이체 실행</Button>
                </div>
              </div>
              <div className="payment-cards">
                {data.payments.map((p) => (
                  <button key={p.id} onClick={() => setDrawer(`${p.recipient} 지급 상세`)}>
                    <div>
                      <span className="recipient-icon">{p.recipient.slice(0, 1)}</span>
                      <div>
                        <b>{p.recipient}</b>
                        <small>
                          {p.type} · {p.id}
                        </small>
                      </div>
                    </div>
                    <strong>{money(p.amount)}</strong>
                    <Status>{p.state}</Status>
                    {p.reason && <p>{p.reason}</p>}
                  </button>
                ))}
              </div>
            </>
          )}
        </Panel>
      )}
    </>
  );
}

export default Operations;
