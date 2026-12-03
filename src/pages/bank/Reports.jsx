/**
 * 담당자: 최윤하
 * 날짜: 2026-12-03
 * 기능: 은행 정산 리포트의 조회 조건, 주요 지표, 시연 추이 및 처리 품질을 표시합니다.
 */
import { money } from "../../utils/format.js";
import Button from "../../components/ui/Button.jsx";
import Icon from "../../components/ui/Icon.jsx";
import Panel from "../../components/ui/Panel.jsx";

const reportStats = [
  {
    label: "총 매출",
    value: money(28640000),
    note: "이전 기간 대비 +8.4%",
    icon: "chart",
    tone: "sales",
  },
  {
    label: "지급액",
    value: money(25920000),
    note: "매출과 별도 집계",
    icon: "check",
    tone: "paid",
  },
  { label: "미지급액", value: money(280000), note: "보류·실패 3건", icon: "bell", tone: "pending" },
  { label: "실패율", value: "1.2%", note: "표본 248건", icon: "chart", tone: "failed" },
];

function Reports() {
  return (
    <div className="bank-report">
      <header className="report-heading">
        <div>
          <h1>정산 리포트</h1>
          <p>매출 흐름과 지급 현황, 정산 처리 품질을 확인합니다.</p>
        </div>
        <div className="report-heading-mark" aria-hidden="true">
          <Icon name="chart" />
        </div>
      </header>
      <div className="report-filters">
        <select aria-label="조회 기간">
          <option>최근 30일</option>
        </select>
        <select aria-label="업종">
          <option>업종 전체</option>
        </select>
        <select aria-label="지역">
          <option>지역 전체</option>
        </select>
        <select aria-label="거래시간">
          <option>거래시간 전체</option>
        </select>
        <Button variant="ghost">조건 적용</Button>
      </div>
      <dl className="report-stats" aria-label="정산 주요 지표">
        {reportStats.map(({ label, value, note, icon, tone }) => (
          <div className={`report-stat report-stat--${tone}`} key={label}>
            <span className="report-stat-icon">
              <Icon name={icon} />
            </span>
            <div>
              <dt>{label}</dt>
              <dd>{value}</dd>
              <small>{note}</small>
            </div>
          </div>
        ))}
      </dl>
      <div className="report-grid">
        <Panel
          title="일별 매출과 지급액 추이"
          action={
            <div className="chart-legend">
              <span>
                <i />
                매출
              </span>
              <span>
                <i className="payout" />
                지급액
              </span>
            </div>
          }
        >
          <div className="chart">
            <div className="chart-y" aria-hidden="true">
              <span>400만</span>
              <span>300만</span>
              <span>200만</span>
              <span>100만</span>
              <span>0</span>
            </div>
            <svg
              viewBox="0 0 600 180"
              preserveAspectRatio="none"
              role="img"
              aria-label="일별 추이. 매출과 지급액이 등락하며 상승하고, 매출이 지급액보다 높습니다."
            >
              <path
                className="chart-gridlines"
                d="M0 0H600 M0 45H600 M0 90H600 M0 135H600 M0 180H600"
              />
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
        <div className="report-quality">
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
    </div>
  );
}

export default Reports;
