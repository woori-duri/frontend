/**
 * 담당자: 최윤하
 * 날짜: 2026-11-26
 * 기능: 모든 분석 탭에서 열 수 있는 시연용 AI 분석 사이드 패널을 제공합니다.
 */
import { useState } from "react";
import { formatAmount, formatCount } from "./ReportCharts.jsx";

const suggestions = ["결제액 추이를 요약해 줘", "거래량이 가장 큰 업종은?", "환불 현황을 알려줘"];

/**
 * 담당자: 최윤하
 * 날짜: 2026-11-26
 * 기능: 자연어 입력의 키워드를 시연용 집계 응답으로 연결하고 지원하지 않는 요청을 구분합니다.
 */
function answerQuestion(question, snapshot) {
  const top = snapshot.byIndustry[0];
  if (snapshot.empty)
    return "선택된 조건에 표시할 시연 데이터가 없습니다. 필터를 변경한 뒤 다시 요청해 주세요.";
  if (/예측|다음|향후/.test(question))
    return "미래 예측 탭에서 예측 기간과 시연용 전망 차트를 볼 수 있습니다. 실제 예측 모델은 아직 연결되지 않았습니다.";
  if (/이상|위험|급증/.test(question))
    return `이상징후 탭에 선택 조건과 일치하는 시연 사례 ${snapshot.anomalies.length}건이 있습니다. 이는 부정거래 판정이 아닙니다.`;
  if (/고객|군집/.test(question))
    return "고객 분석 탭에 군집 분포 예시를 준비했습니다. 실제 고객 식별 데이터와 군집 모델은 아직 연결되지 않았습니다.";
  if (/환불|취소/.test(question))
    return `선택 조건의 시연용 취소·환불 추정은 ${formatCount(snapshot.refundCount)}건, 비율은 ${snapshot.refundRate.toFixed(1)}%입니다.`;
  if (/업종|성장/.test(question))
    return `${top.name} 업종의 결제액이 ${formatAmount(top.amount)}으로 선택 조건 내 가장 큽니다. 비중은 ${top.share.toFixed(1)}%입니다.`;
  if (/결제|거래|매출|추이/.test(question))
    return `선택 조건의 총 결제액은 ${formatAmount(snapshot.amount)}, 거래 건수는 ${formatCount(snapshot.count)}건입니다. 종합 분석 탭에서 12개 구간의 추이를 확인할 수 있습니다.`;
  return "이 시연 패널은 결제액, 업종, 환불, 예측, 이상징후, 고객 군집 관련 예시 질문만 처리합니다. 실제 금융 특화 LLM은 아직 연결되지 않았습니다.";
}

function ReportAssistant({ open, onClose, snapshot }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  if (!open) return null;
  const send = (value = question) => {
    const clean = value.trim();
    if (!clean) return;
    setMessages((current) => [
      ...current,
      { role: "user", text: clean },
      { role: "assistant", text: answerQuestion(clean, snapshot) },
    ]);
    setQuestion("");
  };
  return (
    <div className="report-assistant-backdrop" onClick={onClose}>
      <aside
        className="report-assistant"
        role="dialog"
        aria-modal="true"
        aria-label="AI 분석 어시스턴트"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="report-assistant-head">
          <div>
            <span>✧ AI 분석 어시스턴트</span>
            <small>시연용 응답 · 실제 LLM 미연동</small>
          </div>
          <button onClick={onClose} aria-label="AI 분석 패널 닫기">
            ×
          </button>
        </div>
        <div className="report-assistant-messages">
          <div className="report-assistant-message assistant">
            안녕하세요. 현재 필터에 적용된 시연용 리포트 수치를 안내합니다. 질문 예시를 선택하거나
            직접 입력해 주세요.
          </div>
          {messages.map((message, index) => (
            <div className={`report-assistant-message ${message.role}`} key={index}>
              {message.text}
            </div>
          ))}
        </div>
        <div className="report-assistant-suggestions">
          {suggestions.map((item) => (
            <button type="button" key={item} onClick={() => send(item)}>
              {item}
            </button>
          ))}
        </div>
        <form
          className="report-assistant-form"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <input
            aria-label="분석 질문"
            placeholder="분석 내용을 질문해 주세요"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
          <button type="submit" disabled={!question.trim()}>
            전송
          </button>
        </form>
      </aside>
    </div>
  );
}

export default ReportAssistant;
