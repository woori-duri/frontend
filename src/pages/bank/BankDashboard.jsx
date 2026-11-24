import { money } from "../../utils/format.js";
import Status from "../../components/ui/Status.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Panel from "../../components/ui/Panel.jsx";
import Timeline from "../../components/settlement/Timeline.jsx";
import SettlementTable from "../../components/settlement/SettlementTable.jsx";

function BankDashboard({ data, navigate, setDrawer }) {
  const completed = data.payments
    .filter((p) => p.state === "완료")
    .reduce((a, p) => a + p.amount, 0);
  return (
    <>
      <div className="stats">
        <StatCard
          label="정산 예정액"
          value={money(200000 - completed)}
          note="대표 회차 3건"
          onClick={() => navigate("정산 운영")}
        />
        <StatCard
          label="지급 완료액"
          value={money(completed)}
          note={completed ? "오늘 처리" : "지급 승인 전"}
          tone="green"
          onClick={() => navigate("모의 자금관리")}
        />
        <StatCard
          label="보류 건수"
          value={`${data.payments.filter((p) => ["보류", "실패"].includes(p.state)).length}건`}
          note={data.scenario === "정상 지급" ? "현재 문제 없음" : data.scenario}
          tone="orange"
          onClick={() => navigate("정산 운영")}
        />
        <StatCard
          label="심사 대기"
          value="3건"
          note="템플릿 1 · 플랫폼 1 · 지급 1"
          tone="purple"
          onClick={() => navigate("심사·승인")}
        />
      </div>
      <div className="grid-main">
        <Panel
          title="오늘 처리 흐름"
          action={
            <button className="link" onClick={() => navigate("정산 운영")}>
              전체 운영 보기 →
            </button>
          }
        >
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
          <div className="flow-summary">
            <div>
              <span>대표 회차</span>
              <b>우리배달 · 2025년 6월 2차</b>
            </div>
            <div>
              <span>총 거래금액</span>
              <b>{money(200000)}</b>
            </div>
            <div>
              <span>회차 상태</span>
              <Status>{data.roundState}</Status>
            </div>
          </div>
        </Panel>
        <Panel title="조치가 필요한 항목">
          <div className="task-list">
            <button onClick={() => navigate("심사·승인")}>
              <span className="task-dot orange" />
              <div>
                <b>우리배달 지급 승인</b>
                <small>3자 대사 및 배분 계산 완료</small>
              </div>
              <Status>승인 대기</Status>
            </button>
            <button onClick={() => navigate("플랫폼 관리")}>
              <span className="task-dot red" />
              <div>
                <b>새봄카페 수수료 오류</b>
                <small>허용 범위 0~10%를 초과했습니다.</small>
              </div>
              <Status tone="red">수정 필요</Status>
            </button>
            <button onClick={() => setDrawer("최근 오류 상세")}>
              <span className="task-dot orange" />
              <div>
                <b>결과 확인 지연 1건</b>
                <small>확정 전 새 지급을 만들지 않습니다.</small>
              </div>
              <Status>확인 중</Status>
            </button>
          </div>
        </Panel>
      </div>
      <Panel
        title="최근 정산 회차"
        action={
          <div className="filters">
            <button className="chip active">전체</button>
            <button className="chip">처리 중</button>
            <button className="chip">완료</button>
          </div>
        }
      >
        <SettlementTable data={data} setDrawer={setDrawer} />
      </Panel>
    </>
  );
}

export default BankDashboard;
