import { money } from "../../utils/format.js";
import Button from "../../components/ui/Button.jsx";
import StatCard from "../../components/ui/StatCard.jsx";
import Panel from "../../components/ui/Panel.jsx";

function Reports() {
  return (
    <>
      <div className="filter-bar">
        <select>
          <option>최근 30일</option>
        </select>
        <select>
          <option>업종 전체</option>
        </select>
        <select>
          <option>지역 전체</option>
        </select>
        <select>
          <option>거래시간 전체</option>
        </select>
        <Button variant="ghost">조건 적용</Button>
      </div>
      <div className="stats report-stats">
        <StatCard label="총 매출" value={money(28640000)} note="이전 기간 대비 +8.4%" />
        <StatCard label="지급액" value={money(25920000)} note="매출과 별도 집계" tone="green" />
        <StatCard label="미지급액" value={money(280000)} note="보류·실패 3건" tone="orange" />
        <StatCard label="실패율" value="1.2%" note="표본 248건" tone="red" />
      </div>
      <div className="report-grid">
        <Panel title="일별 매출과 지급액">
          <div className="chart">
            <div className="chart-y">
              <span>400만</span>
              <span>300만</span>
              <span>200만</span>
              <span>100만</span>
              <span>0</span>
            </div>
            <svg viewBox="0 0 600 180" preserveAspectRatio="none">
              <path
                className="area"
                d="M0 150 L80 116 L160 130 L240 72 L320 92 L400 44 L480 75 L600 34 L600 180 L0 180Z"
              />
              <polyline
                className="line1"
                points="0,150 80,116 160,130 240,72 320,92 400,44 480,75 600,34"
              />
              <polyline
                className="line2"
                points="0,165 80,132 160,142 240,94 320,108 400,68 480,96 600,55"
              />
            </svg>
            <div className="chart-legend">
              <span>
                <i className="blue" />
                매출
              </span>
              <span>
                <i className="green" />
                지급액
              </span>
            </div>
          </div>
        </Panel>
        <Panel title="업종별 지급 비중">
          <div className="donut-wrap">
            <div className="donut">
              <span>
                <b>2,592만</b>
                <small>총 지급액</small>
              </span>
            </div>
            <div className="legend-list">
              <p>
                <i className="blue" />
                배달 <b>46%</b>
              </p>
              <p>
                <i className="green" />
                여행/항공 <b>32%</b>
              </p>
              <p>
                <i className="purple" />
                의약품 <b>22%</b>
              </p>
            </div>
          </div>
        </Panel>
      </div>
      <Panel title="처리 품질">
        <div className="metrics">
          <div>
            <span>평균 처리시간</span>
            <b>18분 24초</b>
            <small>이전 대비 2분 단축</small>
          </div>
          <div>
            <span>중앙값</span>
            <b>14분 08초</b>
            <small>표본수 248건</small>
          </div>
          <div>
            <span>마지막 집계</span>
            <b>오늘 10:00</b>
            <small>중복 제거 완료</small>
          </div>
          <div>
            <span>연령대 분석</span>
            <b>분석 불가</b>
            <small>샘플 데이터에 연령 정보 없음</small>
          </div>
        </div>
        <div className="notice purple">
          <b>AI 해설 · 시뮬레이션</b>
          <span>
            지급 실패율은 1.2%로 낮지만 계좌 정보 오류가 실패 3건 중 2건을 차지합니다. 계산된 지표를
            설명하는 보조 문구이며 판단은 담당자가 합니다.
          </span>
        </div>
      </Panel>
    </>
  );
}

export default Reports;
