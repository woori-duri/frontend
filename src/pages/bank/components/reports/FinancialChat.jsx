/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 금융 AI 데이터 기준일과 기본 조회 기간을 구분된 날짜 영역으로 표시합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 새 금융 AI 대화에 추천 질문을 표시하고 대화 문맥과 분석 결과를 관리합니다.
 */
import { useEffect, useRef, useState } from "react";
import Button from "../../../../components/ui/Button.jsx";
import Icon from "../../../../components/ui/Icon.jsx";
import { apiFetch } from "../../../../utils/api.js";
import { createFinancialChatSession } from "./financialChatSession.js";
import { ReportFailure } from "./ReportFeedback.jsx";
import FinancialChatResult from "./FinancialChatResult.jsx";

const suggestedQuestions = [
  {
    title: "성장 플랫폼 3 곳의 결제 전망",
    description: "직전 기간 대비 성장률로 대상을 고르고 30일 전망을 비교합니다.",
    icon: "trend",
    text: "최근 30일간 직전 기간 대비 결제금액 증가율이 가장 높은 플랫폼 3 곳을 찾아서 각각의 향후 30일간 결제금액을 예측하고 성장 추세를 비교해 줘.",
  },
  {
    title: "결제 취소가 잦은 플랫폼의 이상징후",
    description: "취소율이 가장 높은 곳의 일별 결제 추이와 평소와 다른 움직임을 확인합니다.",
    icon: "shield",
    text: "최근 7일 취소 비율이 가장 높은 플랫폼의 일별 결제 추이와 이상징후를 보여줘.",
  },
  {
    title: "결제가 가장 많이 줄어든 업종의 전망",
    description: "직전 기간보다 결제가 줄어든 업종을 찾아 실제 흐름과 7일 전망을 확인합니다.",
    icon: "chart",
    text: "최근 한 달 결제금액이 가장 크게 감소한 업종을 골라 일별 결제 추이와 향후 7일 전망을 보여줘.",
  },
  {
    title: "결제금액 상위 두 업종의 결제 특징",
    description: "결제 규모로 업종을 고른 뒤 대표 유형과 함께 나타나는 특징을 비교합니다.",
    icon: "network",
    text: "최근 30일간 결제금액 상위 2 개 업종을 찾아서 각 업종의 결제 패턴 군집과 연관규칙을 분석하고 결제 특성의 주요 차이점을 알려줘.",
  },
];
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 대화 시작 전에 추천 질문을 제공하고 금융 분석의 요청·완료·오류 상태를 표시합니다.
 */
export default function FinancialChat({ ReportTable, dataAsOf, defaultStartDate, defaultEndDate }) {
  const [directory, setDirectory] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    const paths = ["templates", "bank-platforms/merchants/all"];
    Promise.allSettled(
      paths.map(async (path) => {
        const response = await apiFetch(`/api/v1/platform-registration/${path}`, {
          signal: controller.signal,
        });
        return response.ok ? response.json() : [];
      }),
    ).then((responses) => {
      if (controller.signal.aborted) return;
      setDirectory(
        responses.flatMap(({ value }) =>
          Array.isArray(value)
            ? value.map(({ platform_id, platform_name, merchant_id, merchant_name }) => ({
                platform_id,
                platform_name,
                merchant_id,
                merchant_name,
              }))
            : [],
        ),
      );
    });
    return () => controller.abort();
  }, []);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState([]);
  const requestRef = useRef(null);
  const inputRef = useRef(null);
  const latestTurnRef = useRef(null);
  const [session] = useState(() => createFinancialChatSession(apiFetch));
  useEffect(
    () => () => {
      requestRef.current?.abort();
      session.reset();
    },
    [session],
  );
  useEffect(() => {
    if (turns.length) latestTurnRef.current?.scrollIntoView({ block: "start" });
  }, [turns.length]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input || CSS.supports("field-sizing", "content")) return;
    const resize = () => {
      input.style.height = "auto";
      input.style.height = `${input.scrollHeight}px`;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [question]);

  function prepareQuestion(text) {
    setQuestion(text);
    inputRef.current?.focus();
  }

  function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || requestRef.current) return;
    setQuestion("");
    runAnalysis({ id: turns.length, text });
  }

  function startConversation() {
    requestRef.current?.abort();
    requestRef.current = null;
    session.reset();
    setQuestion("");
    setTurns([]);
    inputRef.current?.focus();
  }

  /**
   * 담당자: 최윤하
   * 날짜: 2026-12-08
   * 기능: 현재 대화의 문맥으로 분석을 요청하고 초기화된 대화에는 늦은 응답을 반영하지 않습니다.
   */
  async function runAnalysis({ id, text, retry = false }) {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const updateTurn = (value) =>
      setTurns((current) =>
        current.map((turn) => (turn.id === id ? { id, text, ...value, pending: false } : turn)),
      );
    const turn = { id, text, pending: true };
    setTurns((current) =>
      retry ? current.map((item) => (item.id === id ? turn : item)) : [...current, turn],
    );
    try {
      const body = await session.ask(text, controller.signal);
      if (!controller.signal.aborted)
        updateTurn(
          body.status === "error"
            ? { error: "분석을 완료하지 못했습니다. 다시 시도하거나 대상과 기간을 좁혀 주세요." }
            : { result: body },
        );
    } catch (error) {
      if (!controller.signal.aborted)
        updateTurn({
          error:
            error instanceof TypeError
              ? "연결이 끊겼습니다. 잠시 후 다시 시도해 주세요."
              : error.message,
        });
    } finally {
      if (requestRef.current === controller) requestRef.current = null;
    }
  }

  const current = turns.at(-1);
  const shownAsOf =
    [...turns].reverse().find(({ result }) => result?.metadata?.data_as_of)?.result.metadata
      .data_as_of ?? dataAsOf;

  return (
    <section className="report-ai" aria-labelledby="report-ai-title">
      <header className="report-ai-header">
        <div>
          <h2 id="report-ai-title">우리두리 금융 AI</h2>
          <dl className="report-ai-dates">
            {shownAsOf && (
              <div>
                <dt>데이터 기준일 (KST)</dt>
                <dd>{shownAsOf}</dd>
              </div>
            )}
            {defaultStartDate && defaultEndDate && (
              <div>
                <dt>기본 조회 기간</dt>
                <dd>
                  {defaultStartDate} ~ {defaultEndDate}
                </dd>
              </div>
            )}
          </dl>
        </div>
        {current && (
          <Button variant="secondary" onClick={startConversation}>
            새 대화
          </Button>
        )}
      </header>
      {!current && (
        <>
          <div className="report-ai-welcome">
            <span className="report-ai-symbol">
              <Icon name="sparkles" size={24} />
            </span>
            <h3>조건을 고르고 비교하는 분석을 한 문장으로</h3>
            <p>
              평소 쓰는 말로 대상, 기간, 이어서 확인할 내용을 함께 적어 보세요. 조건에 맞는 대상을
              찾고 비교와 예측 결과를 한곳에 정리합니다.
            </p>
          </div>
          <section className="report-ai-suggestions" aria-labelledby="report-ai-suggestions">
            <h3 id="report-ai-suggestions">추천 분석 질문</h3>
            <p>카드를 선택하면 질문이 입력됩니다. 조건을 수정한 뒤 분석을 요청할 수 있습니다.</p>
            <div>
              {suggestedQuestions.map(({ title, description, icon, text }) => (
                <button key={title} type="button" onClick={() => prepareQuestion(text)}>
                  <span className="report-ai-symbol">
                    <Icon name={icon} size={17} />
                  </span>
                  <span className="report-ai-suggestion-text">
                    <strong>{title}</strong>
                    <span>{description}</span>
                  </span>
                  <Icon name="arrow-up-right" size={15} />
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      {turns.map((turn) => (
        <article
          key={turn.id}
          ref={turn === current ? latestTurnRef : null}
          className="report-ai-turn"
          aria-label={`분석 대화 ${turn.id + 1}`}
        >
          <p className="report-ai-question">
            <strong>분석 요청</strong>
            {turn.text}
          </p>
          <div className="report-ai-answer">
            <h3>
              <span className="report-ai-symbol">
                <Icon name="sparkles" size={17} />
              </span>
              우리두리 금융 AI
            </h3>
            {turn.pending && (
              <p className="report-ai-pending" role="status">
                <span aria-hidden="true" />
                금융 데이터를 분석하고 있습니다.
              </p>
            )}
            {turn.error &&
              (turn === current ? (
                <ReportFailure onRetry={() => runAnalysis({ ...turn, retry: true })}>
                  {turn.error}
                </ReportFailure>
              ) : (
                <p role="alert">{turn.error}</p>
              ))}
            {turn.result && (
              <FinancialChatResult
                result={turn.result}
                directory={directory}
                ReportTable={ReportTable}
                dataAsOf={dataAsOf}
                onPrepare={turn === current ? prepareQuestion : undefined}
                alternative={suggestedQuestions[0].text}
              />
            )}
          </div>
        </article>
      ))}
      <form className="report-ai-composer" onSubmit={ask} aria-label="금융 AI 분석 요청">
        <label htmlFor="report-ai-question">분석 질문</label>
        <textarea
          id="report-ai-question"
          ref={inputRef}
          placeholder="분석하고 싶은 내용을 입력해 주세요."
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={1000}
          rows={3}
        />
        <div>
          {current && <small>이전 분석을 이어서 질문할 수 있습니다.</small>}
          <Button type="submit" disabled={current?.pending || !question.trim()}>
            <Icon name="arrow-up" size={17} /> 분석 요청
          </Button>
        </div>
      </form>
    </section>
  );
}
