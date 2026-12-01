/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 실제 정보계 통계·예측과 시연용 분석 탭의 필터와 출처를 구분합니다.
 */
import { useMemo, useState } from "react";
import { getReportSnapshot, reportOptions } from "./reports/reportMock.js";
import { Anomalies, Customers, Fusion } from "./reports/ReportSections.jsx";
import ReportAssistant from "./reports/ReportAssistant.jsx";
import { getDemoReport, reportIndustries, reportPlatforms } from "./reports/reportData.js";
import SourceBadge from "./reports/SourceBadge.jsx";
import LiveReport from "./reports/LiveReport.jsx";
import LiveForecast from "./reports/LiveForecast.jsx";

const tabs = [
  ["overview", "▥", "종합 분석"],
  ["forecast", "⌁", "미래 예측"],
  ["anomalies", "◇", "이상징후 분석"],
  ["customers", "♧", "고객 분석"],
  ["fusion", "▱", "융합 분석"],
];
const initialFilters = { period: "30", industry: "all", platform: "all" };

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
  const demoReport = useMemo(() => getDemoReport(filters), [filters]);
  const snapshot = useMemo(() => getReportSnapshot(filters), [filters]);
  const industryOptions = [
    ["all", "전체 업종"],
    ...reportIndustries.map((item) => [item.code, item.name]),
  ];
  const platformOptions = [
    ["all", "전체 플랫폼"],
    ...reportPlatforms.map((item) => [item.code, item.name]),
  ];
  const updateDraft = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const contentProps = { snapshot, filters, onDetail: setSelectedDetail };

  return (
    <div className="report-page">
      <div className="report-toolbar">
        <div>
          <span className="report-demo-badge">데이터 안내</span>
          <span>
            종합 분석과 미래 예측은 로컬 정보계 DB의 테스트용 가상 거래를 사용합니다. 다른 분석 탭은
            시연용입니다.
          </span>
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
      {tab !== "overview" && tab !== "forecast" && (
        <div className="report-filter-bar">
          <div className="report-filter-heading">
            <strong>분석 조건</strong>
            <small>기간 기준일: 2026.11.30 · 조건 적용을 누르면 화면에 반영됩니다.</small>
          </div>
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
            label="플랫폼"
            value={draft.platform}
            options={platformOptions}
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
      )}
      {tab === "overview" ? (
        <LiveReport />
      ) : tab === "forecast" ? (
        <LiveForecast />
      ) : snapshot.empty ? (
        <section className="report-empty" role="status">
          <SourceBadge status="mock" />
          <b>표시할 시연 데이터가 없습니다.</b>
          <span>분석 조건을 바꿔 다시 적용해 주세요.</span>
        </section>
      ) : (
        <>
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
            <small>
              분석 상세 · <SourceBadge status="mock" />
            </small>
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
        report={demoReport}
        filters={filters}
      />
    </div>
  );
}

export default Reports;
