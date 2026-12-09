/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
import { money } from "../../utils/format.js";
import Icon from "../../components/ui/Icon.jsx";
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";
import Timeline from "../../components/settlement/Timeline.jsx";
import SettlementTable from "../../components/settlement/SettlementTable.jsx";

function Transactions({ data, setDrawer, setToast }) {
  return (
    <>
      <Panel title="2025년 6월 2차">
        <div className="round-head">
          <div>
            <Status>{data.roundState}</Status>
            <h2>우리배달 정산 회차</h2>
            <p>거래 2 건 · 입점사 2 곳 · 지급 3 건</p>
          </div>
          <b>{money(200000)}</b>
        </div>
        <Timeline current={data.roundState === "완료" ? 6 : data.approved ? 4 : 3} />
        {data.scenario !== "정상 지급" && (
          <div className="issue-banner">
            <Icon name="bell" />
            <div>
              <b>은행 확인 요청</b>
              <p>{data.payments.find((p) => p.reason)?.reason}</p>
            </div>
            <Button onClick={() => setToast("보완 자료 메모를 은행에 전달했습니다.")}>
              자료 보완
            </Button>
          </div>
        )}
        <SettlementTable data={data} setDrawer={setDrawer} />
      </Panel>
    </>
  );
}

export default Transactions;
