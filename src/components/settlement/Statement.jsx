/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 명세 항목의 금액을 오른쪽에 일관되게 정렬합니다.
 */
import { money } from "../../utils/format.js";
import Status from "../ui/Status.jsx";
import Button from "../ui/Button.jsx";
import Panel from "../ui/Panel.jsx";

function Statement({ data, merchant, setDrawer }) {
  return (
    <Panel
      title="2025년 6월 2차 정산 명세"
      action={
        <Button variant="ghost" onClick={() => setDrawer("명세서 미리보기")}>
          명세서 보기
        </Button>
      }
    >
      <div className="statement-head">
        <div>
          <span>적용 기간</span>
          <b>2025. 06. 09 ~ 06. 15</b>
        </div>
        <div>
          <span>지급 완료 시각</span>
          <b>{data.roundState === "완료" ? "2025. 06. 18. 10:16" : "지급 전"}</b>
        </div>
        <Status>{data.roundState}</Status>
      </div>
      <div className="statement-lines">
        <p>
          <span>{merchant ? "한강분식 주문 매출" : "총 주문 매출"}</span>
          <b className="amount-value">{money(merchant ? 111111 : 200000)}</b>
        </p>
        <p>
          <span>PG 수수료</span>
          <b className="amount-value">{money(0)}</b>
        </p>
        <p>
          <span>플랫폼 수수료 10 %</span>
          <b className="amount-value">− {money(merchant ? 11111 : 20000)}</b>
        </p>
        <p className="total">
          <span>{merchant ? "최종 지급액" : "입점사 판매대금"}</span>
          <b className="amount-value">{money(merchant ? 100000 : 180000)}</b>
        </p>
      </div>
      <div className="notice blue">
        <b>계산 기준</b>
        <span>
          원화 정수로 반올림하고, 플랫폼 수수료와 각 입점사 지급은 독립된 지급 건으로 처리합니다.
        </span>
      </div>
    </Panel>
  );
}

export default Statement;
