/** 담당자: 최윤하 / 날짜: 2026-12-10 / 기능: 질문 작성 영역의 추천 질문에서 주요 조건을 강조합니다. */
/** 담당자: 최윤하 / 날짜: 2026-12-10 / 기능: 분석 질문 안내를 추천 질문 영역에 한 줄로 표시합니다. */
/** 담당자: 최윤하 / 날짜: 2026-12-10 / 기능: 추천 분석 카드에 입력할 질문 전문을 표시합니다. */
/** 담당자: 김다윤 / 날짜: 2026-12-09 / 기능: 금융 AI 데이터 기준일과 기본 조회 기간을 구분된 날짜 영역으로 표시합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-09
 * 기능: 금융 AI 대화와 분석 결과를 관리하고 은행 플랫폼 이름 목록을 불러옵니다.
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
    icon: "trend",
    keywords: /(최근 30일간|결제금액 증가율|플랫폼 3\s곳|향후 30일간 결제금액|성장 추세)/,
    text: "최근 30일간 직전 기간 대비 결제금액 증가율이 가장 높은 플랫폼 3 곳을 찾아서 각각의 향후 30일간 결제금액을 예측하고 성장 추세를 비교해 줘.",
  },
  {
    title: "결제 취소가 잦은 플랫폼의 이상징후",
    icon: "shield",
    keywords: /(최근 7일|취소 비율이 가장 높은 플랫폼|일별 결제 추이|이상징후)/,
    text: "최근 7일 취소 비율이 가장 높은 플랫폼의 일별 결제 추이와 이상징후를 보여줘.",
  },
  {
    title: "결제가 가장 많이 줄어든 업종의 전망",
    icon: "chart",
    keywords: /(최근 한 달|결제금액이 가장 크게 감소한 업종|일별 결제 추이|향후 7일 전망)/,
    text: "최근 한 달 결제금액이 가장 크게 감소한 업종을 골라 일별 결제 추이와 향후 7일 전망을 보여줘.",
  },
  {
    title: "결제금액 상위 두 업종의 결제 특징",
    icon: "network",
    keywords: /(최근 30일간|결제금액 상위 2\s개 업종|결제 패턴 군집|연관규칙|주요 차이점)/,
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
    const paths = ["bank-platforms/merchants/all", "bank-platforms/names"];
    Promise.allSettled(
      paths.map(async (path) => {
        const response = await apiFetch(`/api/v1/platform-registration/${path}`, {
          signal: controller.signal,
        });
        return response.ok ? response.json() : [];
      }),
    ).then((responses) => {
      if (controller.signal.aborted) return;
      setDirectory(responses.flatMap(({ value }) => (Array.isArray(value) ? value : [])));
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

  const recommendations = (
    <section className="report-ai-suggestions" aria-labelledby="report-ai-suggestions">
      <h3 id="report-ai-suggestions">추천 분석 질문</h3>
      <p>추천 질문을 선택하거나 분석할 대상과 기간을 직접 입력해 보세요.</p>
      <div>
        {suggestedQuestions.map(({ title, icon, text, keywords }) => (
          <button key={title} type="button" onClick={() => prepareQuestion(text)}>
            <span className="report-ai-symbol">
              <Icon name={icon} size={17} />
            </span>
            <span className="report-ai-suggestion-text">
              <strong>{title}</strong>
              <span>
                {text.split(keywords).map((part, index) =>
                  index % 2 === 0 ? (
                    part
                  ) : (
                    <span key={index} className="font-semibold text-[#a94f7d]">
                      {part}
                    </span>
                  ),
                )}
              </span>
            </span>
            <Icon name="arrow-up-right" size={15} />
          </button>
        ))}
      </div>
    </section>
  );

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
      {!current && recommendations}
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
          <Button type="submit" disabled={current?.pending || !question.trim()}>
            <Icon name="arrow-up" size={17} /> 분석 요청
          </Button>
        </div>
        {current?.result && recommendations}
      </form>
    </section>
  );
}
