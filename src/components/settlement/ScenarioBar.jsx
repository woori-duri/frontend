/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
import { useState } from "react";
import { scenarios, scenarioDescriptions } from "../../constants/scenarios.js";
import Icon from "../ui/Icon.jsx";
import Status from "../ui/Status.jsx";
import Button from "../ui/Button.jsx";

function ScenarioBar({ data, applyScenario, reset }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="scenario-bar">
      <div>
        <span className="scenario-icon">
          <Icon name="arrows" />
        </span>
        <div>
          <b>샘플 시나리오</b>
          <small>선택한 상황이 세 역할의 동일 회차에 함께 반영됩니다.</small>
        </div>
      </div>
      <div className="scenario-actions">
        <Status>{data.scenario}</Status>
        <select value={data.scenario} onChange={(e) => applyScenario(e.target.value)}>
          {scenarios.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <Button variant="ghost" onClick={() => setOpen(!open)}>
          {open ? "설명 닫기" : "상황 설명"}
        </Button>
        <Button variant="text" onClick={reset}>
          초기화
        </Button>
      </div>
      {open && (
        <div className="scenario-help scenario-guide">
          <b>7 개 샘플 시나리오 안내</b>
          <div>
            {scenarios.map((scenario) => (
              <button
                key={scenario}
                className={data.scenario === scenario ? "active" : ""}
                onClick={() => applyScenario(scenario)}
              >
                <strong>{scenario}</strong>
                <span>{scenarioDescriptions[scenario]}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ScenarioBar;
