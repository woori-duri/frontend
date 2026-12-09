/**
 * 담당자: 김수아
 * 날짜: 2026-12-09
 * 기능: AI 초안 생성 전후에 세이피 안내와 현재 단계의 물결 진행 문구를 표시합니다.
 */

import { useEffect, useRef, useState } from "react";
import { B, F } from "../../../../components/ui/BankControls.jsx";

const examples = [
  {
    title: "의약품 도매",
    icon: "✚",
    description: "약국에 의약품을 공급하며, 납품 완료 후 거래를 확정합니다.",
  },
  {
    title: "항공권 판매",
    icon: "✈",
    description: "항공권을 판매하며, 발권 후 출발 전까지 취소가 발생할 수 있습니다.",
  },
];

const progressMessages = [
  "입력 내용을 읽고 있어요",
  "업종에 맞는 정산 흐름을 살펴보고 있어요",
  "정산 기준을 정리하고 있어요",
];

export default function AiDraftDialog({ onDismiss, onCreate }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    input.current.focus();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (!loading) return undefined;
    const timer = window.setInterval(() => {
      setProgressStep((step) => Math.min(step + 1, progressMessages.length - 1));
    }, 2400);
    return () => window.clearInterval(timer);
  }, [loading]);

  function updateDescription(value) {
    setDescription(value);
    setError("");
  }

  return (
    <dialog
      ref={dialog}
      className="ai-create-modal"
      aria-labelledby="ai-create-title"
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <form
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (loading) return;
          setProgressStep(0);
          setLoading(true);
          const message = await onCreate(description);
          setLoading(false);
          if (message) {
            setError(message);
            input.current.focus();
          }
        }}
      >
        <div className="ai-create-head">
          <div>
            <span className="chip ai">AI 초안</span>
            <h2 id="ai-create-title">정산 상황을 편하게 설명해주세요</h2>
          </div>
          <button type="button" className="icon-close" aria-label="닫기" onClick={onDismiss}>
            ×
          </button>
        </div>

        <p className="ai-create-prompt" id="ai-create-prompt">
          <span className="ai-guidance-icon" aria-hidden="true">
            ✦
          </span>
          <span>
            어떤 서비스를 운영하고 있나요?
            <br />
            거래가 완료되는 시점도 함께 알려주세요.
          </span>
        </p>

        <F label="업종 · 서비스 설명">
          <textarea
            ref={input}
            rows={4}
            value={description}
            onChange={(event) => updateDescription(event.target.value)}
            placeholder={
              "예: 약국에 의약품을 공급하는 도매 플랫폼입니다.\n납품 완료 후 거래를 확정합니다."
            }
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "ai-create-prompt ai-create-error" : "ai-create-prompt"}
          />
        </F>
        {error && (
          <p className="ai-error" id="ai-create-error" role="alert">
            {error}
          </p>
        )}

        {!loading && (
          <section className="ai-create-examples" aria-labelledby="ai-create-examples-title">
            <div className="ai-create-examples-heading">
              <h3 id="ai-create-examples-title">이렇게 입력해보세요</h3>
              <span>예시를 누르면 입력창에 채워져요</span>
            </div>
            {examples.map((example) => (
              <button
                type="button"
                key={example.title}
                className="ai-create-example"
                onClick={() => {
                  updateDescription(example.description);
                  input.current.focus();
                }}
              >
                <span className="ai-guidance-icon" aria-hidden="true">
                  {example.icon}
                </span>
                <span>
                  <strong>{example.title}</strong>
                  <small>{example.description}</small>
                </span>
              </button>
            ))}
          </section>
        )}

        {loading ? (
          <section
            className="ai-create-loading"
            aria-label="AI 초안 생성 진행 상태"
            aria-live="polite"
          >
            <div className="ai-create-loading-mascot" aria-hidden="true">
              <img src="/wooriduri.png" alt="" />
            </div>
            <div className="ai-create-loading-messages">
              {progressMessages.map((message, index) => (
                <div
                  key={message}
                  className={`ai-create-loading-message ${index === progressStep ? "current" : index < progressStep ? "done" : "upcoming"}`}
                >
                  <span className="ai-create-loading-mark" aria-hidden="true">
                    {index < progressStep ? "✓" : index === progressStep ? "•••" : "○"}
                  </span>
                  {index === progressStep ? (
                    <span className="ai-create-loading-wave">
                      <span className="sr-only">{message}</span>
                      <span aria-hidden="true">
                        {Array.from(message.matchAll(/\S+|\s+/g), ({ 0: word, index: start }) =>
                          word.trim() ? (
                            <span className="ai-create-loading-word" key={start}>
                              {Array.from(word, (letter, offset) => (
                                <span key={offset} style={{ "--letter-index": start + offset }}>
                                  {letter}
                                </span>
                              ))}
                            </span>
                          ) : (
                            word
                          ),
                        )}
                      </span>
                    </span>
                  ) : (
                    <span>{message}</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="ai-create-ready" aria-label="AI 초안 생성 안내">
            <div className="ai-create-ready-mascot" aria-hidden="true">
              <img src="/wooriduri.png" alt="" />
            </div>
            <div className="ai-create-ready-copy">
              <strong>세이피가 정산 초안을 도와드릴게요</strong>
              <span>내용을 입력하고 AI 초안 생성을 눌러주세요</span>
              <small>내용 확인 · 업종 분석 · 기준 정리</small>
              <small>AI 초안은 담당자 검토·승인 후 적용됩니다.</small>
            </div>
          </section>
        )}
        <div className="ai-create-actions">
          <button type="button" className="btn" onClick={onDismiss}>
            취소
          </button>
          <B primary disabled={loading}>
            {loading ? "생성 중…" : "AI 초안 생성"}
          </B>
        </div>
      </form>
    </dialog>
  );
}
