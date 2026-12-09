/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
import { money } from "../../utils/format.js";
import Icon from "../../components/ui/Icon.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Panel from "../../components/ui/Panel.jsx";
import Timeline from "../../components/settlement/Timeline.jsx";

function PlatformDashboard({ data }) {
  return (
    <>
      <div className="scope-banner">
        <Icon name="check" />
        <span>우리배달 소속 데이터만 표시됩니다.</span>
        <small>다른 플랫폼 정보는 조회할 수 없습니다.</small>
      </div>
      <div className="stats">
        <StatCard label="전체 거래" value={money(200000)} note="주문 2 건" />
        <StatCard
          label="정산 예정"
          value={money(data.roundState === "완료" ? 0 : 180000)}
          note="입점사 지급"
          tone="orange"
        />
        <StatCard
          label="지급 완료"
          value={money(
            data.payments
              .slice(1)
              .filter((p) => p.state === "완료")
              .reduce((a, p) => a + p.amount, 0),
          )}
          note="동일 회차 반영"
          tone="green"
        />
        <StatCard label="플랫폼 수수료" value={money(20000)} note="수수료율 10 %" />
      </div>
      <div className="grid-main">
        <Panel title="입점사 지급 진행률">
          <div className="progress-copy">
            <b>{data.payments.filter((p) => p.state === "완료").length} / 3 건 완료</b>
            <span>{data.roundState}</span>
          </div>
          <div className="progress">
            <i
              style={{
                width: `${(data.payments.filter((p) => p.state === "완료").length / 3) * 100}%`,
              }}
            />
          </div>
          <Timeline current={data.roundState === "완료" ? 6 : data.approved ? 4 : 3} />
        </Panel>
        <Panel title="최근 처리 이벤트">
          <div className="event-list">
            <p>
              <i className="green" />
              배분 계산이 완료되었습니다.<small>오늘 09:08</small>
            </p>
            <p>
              <i className="blue" />
              PG 명세와 모의 입금이 일치합니다.<small>오늘 09:04</small>
            </p>
            <p>
              <i className="blue" />
              주문 자료 2 건을 수신했습니다.<small>오늘 09:00</small>
            </p>
          </div>
        </Panel>
      </div>
    </>
  );
}

export default PlatformDashboard;
