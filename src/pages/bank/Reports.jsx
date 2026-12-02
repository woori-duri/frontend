/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 은행 리포트의 기존 분석 메뉴와 AI 금융 분석 화면을 연결합니다.
 */
import { useState } from "react";
import "../../styles/pages/report-workspace.css";
import LiveReport from "./reports/LiveReport.jsx";
import LiveForecast from "./reports/LiveForecast.jsx";
import LiveClusters from "./reports/LiveClusters.jsx";
import LiveAnomalies from "./reports/LiveAnomalies.jsx";
import AiFinance from "./reports/AiFinance.jsx";

const menus = [
  ["overview", "종합 분석", "결제와 정산 실적, 거래 구성 및 교차 분석"],
  ["forecast", "미래 예측", "저장 모델의 일별 결제액과 거래 건수 전망"],
  ["anomalies", "이상징후", "저장된 배치의 탐지 추이와 검토 근거"],
  ["merchants", "입점사 군집", "입점사 단위의 실적과 거래 특성 비교"],
  ["payments", "결제 패턴 군집", "개별 결제 거래 단위의 특성 비교"],
  ["ai", "AI 금융 분석", "자연어 질문에 대한 분석 설명과 시각화 응답"],
];

export default function Reports() {
  const [tab, setTab] = useState("overview");
  const [, title, description] = menus.find(([key]) => key === tab);

  return (
    <div className="analytics-workspace" data-analysis={tab}>
      <div className="analytics-top">
        <header className="analytics-heading">
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
        </header>
        <span className="analytics-test">테스트용 가상 거래</span>
      </div>
      <nav className="analytics-nav" aria-label="리포트 분석 메뉴">
        {menus.map(([id, label]) => (
          <button
            type="button"
            key={id}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {tab === "overview" && <LiveReport />}
      {tab === "forecast" && <LiveForecast />}
      {tab === "anomalies" && <LiveAnomalies />}
      {(tab === "merchants" || tab === "payments") && <LiveClusters key={tab} kind={tab} />}
      {tab === "ai" && <AiFinance />}
      <footer className="analytics-footer">금융 특화 LLM · API 연동 준비 중</footer>
    </div>
  );
}
