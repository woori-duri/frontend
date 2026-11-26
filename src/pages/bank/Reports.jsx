/**
 * 담당자: 최윤하
 * 날짜: 2026-11-26
 * 기능: 은행 관리자 리포트의 분석 탭, 공통 필터와 AI 분석 패널을 연결합니다.
 */
import { useMemo, useState } from "react";
import { industries } from "../../constants/industries.js";
import { getReportSnapshot, reportOptions } from "./reports/reportMock.js";
import { Overview, Forecast, Anomalies, Customers, Fusion } from "./reports/ReportSections.jsx";
import ReportAssistant from "./reports/ReportAssistant.jsx";

const tabs = [
  ["overview", "▥", "종합 분석"],
  ["forecast", "⌁", "미래 예측"],
  ["anomalies", "◇", "이상징후 분석"],
  ["customers", "♧", "고객 분석"],
  ["fusion", "▱", "융합 분석"],
];
const initialFilters = { period: "30", industry: "all", region: "all", platform: "all" };

function FilterSelect({ label, value, options, onChange }) {
  return (
    <label className="report-filter">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Reports() {
  const [tab, setTab] = useState("overview");
  const [draft, setDraft] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [horizon, setHorizon] = useState("3");
  const snapshot = useMemo(() => getReportSnapshot(filters), [filters]);
  const industryOptions = [
    ["all", "전체 업종"],
    ...industries.map((item) => [String(item.industry_id), item.industry_name]),
  ];
  const updateDraft = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const contentProps = { snapshot, filters, onDetail: setSelectedDetail };

  return (
    <div className="report-page">
      <div className="report-toolbar">
        <div>
          <span className="report-demo-badge">시연용 데이터</span>
          <span>실제 분석·모델·외부 API 미연동</span>
        </div>
        <button className="report-ai-button" type="button" onClick={() => setAssistantOpen(true)}>
          ✧ &nbsp;AI 분석 어시스턴트
        </button>
      </div>
      <nav className="report-tabs" aria-label="리포트 분석 메뉴">
        {tabs.map(([key, icon, label]) => (
          <button
            key={key}
            type="button"
            className={tab === key ? "active" : ""}
            aria-current={tab === key ? "page" : undefined}
            onClick={() => {
              setTab(key);
              setSelectedDetail(null);
            }}
          >
            <span aria-hidden="true">{icon}</span>
            {label}
          </button>
        ))}
      </nav>
      <div className="report-filter-bar">
        <FilterSelect
          label="기간"
          value={draft.period}
          options={reportOptions.periods}
          onChange={(value) => updateDraft("period", value)}
        />
        <FilterSelect
          label="업종"
          value={draft.industry}
          options={industryOptions}
          onChange={(value) => updateDraft("industry", value)}
        />
        <FilterSelect
          label="지역"
          value={draft.region}
          options={reportOptions.regions}
          onChange={(value) => updateDraft("region", value)}
        />
        <FilterSelect
          label="플랫폼"
          value={draft.platform}
          options={reportOptions.platforms}
          onChange={(value) => updateDraft("platform", value)}
        />
        <button
          className="report-apply"
          type="button"
          onClick={() => {
            setFilters(draft);
            setSelectedDetail(null);
          }}
        >
          ⌕ &nbsp;조건 적용
        </button>
      </div>
      {snapshot.empty ? (
        <section className="report-empty" role="status">
          <b>표시할 시연 데이터가 없습니다.</b>
          <span>분석 조건을 바꿔 다시 적용해 주세요.</span>
        </section>
      ) : (
        <>
          {tab === "overview" && <Overview {...contentProps} />}
          {tab === "forecast" && (
            <Forecast {...contentProps} horizon={horizon} onHorizonChange={setHorizon} />
          )}
          {tab === "anomalies" && <Anomalies {...contentProps} />}
          {tab === "customers" && <Customers {...contentProps} />}
          {tab === "fusion" && <Fusion {...contentProps} />}
        </>
      )}
      {selectedDetail && (
        <div className="report-detail-backdrop" onClick={() => setSelectedDetail(null)}>
          <aside
            className="report-detail"
            role="dialog"
            aria-modal="true"
            aria-label="분석 상세"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="report-close"
              onClick={() => setSelectedDetail(null)}
              aria-label="닫기"
            >
              ×
            </button>
            <small>분석 상세 · 시연용</small>
            <h2>{selectedDetail.title}</h2>
            <p>{selectedDetail.body}</p>
            {selectedDetail.metrics?.map(([label, value]) => (
              <div className="report-detail-row" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </aside>
        </div>
      )}
      <ReportAssistant
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        snapshot={snapshot}
        filters={filters}
      />
    </div>
  );
}

export default Reports;
