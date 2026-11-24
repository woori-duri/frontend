import { useState } from "react";
import { money } from "../../utils/format.js";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";
import Timeline from "../../components/settlement/Timeline.jsx";

function Trial({ setToast }) {
  const [sales, setSales] = useState(500000);
  return (
    <>
      <div className="notice purple">
        <b>운영과 분리된 체험</b>
        <span>예상 결과만 계산하며 실제 지급이나 원장 변경은 일어나지 않습니다.</span>
      </div>
      <div className="two-col">
        <Panel title="체험 조건">
          <div className="inquiry-form">
            <label>
              <span>업종</span>
              <select>
                <option>배달</option>
                <option>여행/항공</option>
              </select>
            </label>
            <label>
              <span>예상 매출</span>
              <input
                type="number"
                value={sales}
                onChange={(e) => setSales(Number(e.target.value))}
              />
            </label>
            <label>
              <span>플랫폼 수수료</span>
              <input value="10%" readOnly />
            </label>
          </div>
        </Panel>
        <Panel title="예상 정산">
          <div className="trial-result">
            <span>입점사 예상 지급액</span>
            <b>{money(Math.round(sales * 0.9))}</b>
            <p>예상 수수료 {money(Math.round(sales * 0.1))}</p>
            <Timeline current={2} />
            <Button
              onClick={() => setToast("도입 신청 초안을 저장했습니다. 정식 승인과는 별개입니다.")}
            >
              도입 신청 초안 만들기
            </Button>
          </div>
        </Panel>
      </div>
    </>
  );
}

export default Trial;
