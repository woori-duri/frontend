/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 기존 리포트의 시연 데이터만 사용해 AI 분석 화면의 유형별 Mock 응답을 구성합니다.
 */
import { getReportSnapshot } from "./reportMock.js";

const snapshot = getReportSnapshot({ period: "30", industry: "all", platform: "all" });
const base = {
  status: "success",
  intent: "mock_preview",
  analysis: { tool: "LOCAL_DEMO_DATA", validated: true, execution_status: "success" },
  metadata: {
    inference_source: "MOCK_MODEL",
    data_source: "MOCK",
    model: null,
    model_version: null,
    warnings: ["기존 리포트의 시연 데이터로 만든 화면 예시이며 실제 모델 추론 결과가 아닙니다."],
  },
};

/**
 * 담당자: 최윤하
 * 날짜: 2026-12-02
 * 기능: 질문 종류에 따라 기존 시연 수치의 차트 예시 또는 근거 없는 분석을 피한 안내를 반환합니다.
 */
export function getMockAnswer(question) {
  const common = {
    ...base,
    request_id: `mock-${Date.now()}`,
    kpis: [],
    visualizations: [],
    tables: [],
    insights: [],
  };
  if (/군집|클러스터/.test(question)) {
    return {
      ...common,
      answer:
        "기존 리포트에 포함된 시연용 군집 좌표를 표시합니다. 실제 군집 모델의 새 분석 결과는 아닙니다.",
      visualizations: [
        {
          id: "demo-cluster",
          type: "scatter",
          title: "시연용 결제 패턴 군집",
          x_key: "frequency",
          y_key: "average",
          x_label: "거래 빈도",
          y_label: "평균 결제액(원)",
          series: [{ key: "average", label: "평균 결제액", unit: "KRW" }],
          data: snapshot.segments.map((item) => ({
            frequency: item.frequency,
            average: item.average,
            cluster: item.name,
          })),
        },
      ],
      tables: [
        {
          title: "시연용 군집 데이터",
          columns: [
            { key: "name", label: "군집" },
            { key: "frequency", label: "거래 빈도" },
            { key: "average", label: "평균 결제액", unit: "KRW" },
          ],
          rows: snapshot.segments.map(({ name, frequency, average }) => ({
            name,
            frequency,
            average,
          })),
        },
      ],
    };
  }
  if (/미래|예측|향후/.test(question))
    return {
      ...common,
      status: "insufficient_data",
      answer:
        "AI 예측 응답용 모델 결과가 연결되지 않았습니다. 기존 미래 예측 탭의 저장 모델 결과를 확인해 주세요.",
    };
  if (/공공|기상|관광|유동인구/.test(question))
    return {
      ...common,
      status: "unsupported",
      answer: "공공데이터 융합 질문은 실제 분석 도구의 지원 범위를 확인한 뒤 연결할 예정입니다.",
    };
  if (/이상|위험|급증/.test(question))
    return {
      ...common,
      answer: "기존 리포트의 시연용 이상징후 사례입니다. 실제 판정 결과가 아닙니다.",
      tables: [
        {
          title: "시연용 이상징후 사례",
          columns: [
            { key: "date", label: "일자" },
            { key: "industry", label: "업종" },
            { key: "type", label: "유형" },
            { key: "score", label: "점수" },
          ],
          rows: snapshot.anomalies,
        },
      ],
    };
  if (/용어|정산이란|수수료란|뜻/.test(question))
    return {
      ...common,
      status: "unsupported",
      answer: "금융 용어 설명은 실제 모델 연결 후 제공 범위를 확인합니다.",
    };
  if (/결제|정산|업종|플랫폼|거래|통계|비교/.test(question))
    return {
      ...common,
      answer:
        "기존 리포트의 30일 전체 시연 집계를 표시합니다. 질문의 세부 조건을 해석해 조회한 결과는 아닙니다.",
      kpis: [
        { label: "시연 총 결제액", value: snapshot.amount, unit: "KRW" },
        { label: "시연 거래 건수", value: snapshot.count, unit: "count" },
      ],
      visualizations: [
        {
          id: "demo-industry",
          type: "bar",
          title: "시연용 업종별 결제액",
          x_key: "name",
          series: [{ key: "amount", label: "결제액", unit: "KRW" }],
          data: snapshot.byIndustry.map(({ name, amount }) => ({ name, amount })),
        },
      ],
      tables: [
        {
          title: "시연용 업종 집계",
          columns: [
            { key: "name", label: "업종" },
            { key: "amount", label: "결제액", unit: "KRW" },
            { key: "count", label: "거래 건수", unit: "count" },
          ],
          rows: snapshot.byIndustry.map(({ name, amount, count }) => ({ name, amount, count })),
        },
      ],
    };
  return {
    ...common,
    status: "unsupported",
    answer:
      "시연 모드에서 이 질문의 분석 결과는 준비되지 않았습니다. 실제 API 연결 후 지원 여부를 확인해 주세요.",
  };
}
