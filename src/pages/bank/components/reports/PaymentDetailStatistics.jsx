/**
 * 담당자: 최윤하
 * 날짜: 2026-12-10
 * 기능: 은행 리포트에서 간편결제, 시간 패턴, 취소·완료 현황과 플랫폼 집중도를 표시합니다.
 */
import EChart from "../../../../components/charts/EChart.jsx";
import { chartBase } from "../../../../components/charts/chartTheme.js";
import ReportMetrics from "./ReportMetrics.jsx";
import TimeChart from "./TimeChart.jsx";

const dayTypes = { WEEKDAY: "평일", WEEKEND: "주말", HOLIDAY: "공휴일" };
const easyPayLabels = {
  UNKNOWN: "미분류",
  CARD: "카드",
  BALANCE: "잔액",
  MONEY: "충전금",
  ACCOUNT: "계좌",
  TOSS: "토스페이",
  NAVER: "네이버페이",
  KAKAO: "카카오페이",
  SAMSUNG: "삼성페이",
  PAYCO: "페이코",
};

function share(value, ratio) {
  return value == null ? "—" : ratio(value / 100);
}

function EasyPayDetails({ data, Section, Table, format }) {
  const { count, ratio, won } = format;
  const points = data.easy_pay_trend;
  return (
    <>
      {[
        ["easy_pay_provider", "간편결제 서비스별 이용 비중", "간편결제 서비스"],
        ["easy_pay_funding_type", "간편결제 재원별 이용 비중", "결제 재원"],
      ].map(([key, title, column]) => (
        <Section key={key} title={title}>
          {data.easy_pay_dimensions[key].length ? (
            <Table
              columns={[column, "거래 건수", "건수 비중", "결제액", "금액 비중"]}
              numericColumns={[1, 2, 3, 4]}
              rows={data.easy_pay_dimensions[key].map((row) => ({
                key: row.value,
                cells: [
                  easyPayLabels[row.value] ?? row.value,
                  count(row.transaction_count),
                  share(row.count_share, ratio),
                  won(row.payment_amount),
                  share(row.amount_share, ratio),
                ],
              }))}
            />
          ) : (
            <p>조회 기간에 간편결제 내역이 없습니다.</p>
          )}
        </Section>
      ))}
      <Section title="월별 간편결제 비중">
        <TimeChart
          label="월별 간편결제 건수 및 금액 비중"
          format={ratio}
          compact
          series={[
            ["거래 건수 비중", "easy_pay_count_share"],
            ["결제액 비중", "easy_pay_amount_share"],
          ].map(([name, key]) => ({
            name,
            showGaps: true,
            points: points.map((point) => ({
              date: point.date.slice(0, 7),
              value: point[key] == null ? null : point[key] / 100,
            })),
          }))}
        />
        <details>
          <summary>월별 간편결제 상세 보기</summary>
          <Table
            columns={["월", "간편결제 건수", "건수 비중", "간편결제액", "금액 비중"]}
            numericColumns={[1, 2, 3, 4]}
            rows={points.map((row) => ({
              key: row.date,
              cells: [
                row.date.slice(0, 7),
                count(row.easy_pay_count),
                share(row.easy_pay_count_share, ratio),
                won(row.easy_pay_amount),
                share(row.easy_pay_amount_share, ratio),
              ],
            }))}
          />
        </details>
      </Section>
    </>
  );
}

function PaymentTimeDetails({ data, Section, Table, format: { count, won } }) {
  const { hour, day_type: dayType } = data.payment_patterns;
  return (
    <>
      <Section title="시간대별 결제">
        <EChart
          label="시간대별 결제 건수"
          height={290}
          option={{
            ...chartBase,
            legend: { show: false },
            tooltip: {
              ...chartBase.tooltip,
              formatter: ([item]) => {
                const row = hour[item.dataIndex];
                return `${item.name}\n${count(row.transaction_count)}건 · ${won(row.gross_sales)}`;
              },
            },
            xAxis: {
              ...chartBase.categoryAxis,
              type: "category",
              data: hour.map(({ value }) => `${value}시`),
            },
            yAxis: { ...chartBase.valueAxis, type: "value", name: "거래 건수" },
            series: [{ type: "bar", data: hour.map(({ transaction_count }) => transaction_count) }],
          }}
        />
        <details>
          <summary>시간대별 상세 보기</summary>
          <Table
            columns={["시간대", "거래 건수", "결제액"]}
            numericColumns={[1, 2]}
            rows={hour.map((row) => ({
              key: row.value,
              cells: [`${row.value}시`, count(row.transaction_count), won(row.gross_sales)],
            }))}
          />
        </details>
      </Section>
      <Section title="평일·주말·공휴일 결제 비교">
        <Table
          columns={["날짜 유형", "거래 건수", "결제액", "일평균 거래 건수", "일평균 결제액"]}
          numericColumns={[1, 2, 3, 4]}
          rows={dayType.map((row) => ({
            key: row.value,
            cells: [
              dayTypes[row.value],
              count(row.transaction_count),
              won(row.gross_sales),
              count(row.daily_avg_count),
              won(row.daily_avg_sales == null ? null : Math.round(row.daily_avg_sales)),
            ],
          }))}
        />
      </Section>
    </>
  );
}

function TransactionOutcomeDetails({ data, Section, format: { count, ratio } }) {
  const { cancellation, service, platform_concentration: platform } = data;
  const days = (value) => (value == null ? "—" : `${count(value)}일`);
  return (
    <>
      {cancellation && service ? (
        <>
          <Section title={`결제 후 ${cancellation.observation_days}일 이내 취소`}>
            <p className="report-meta">
              {data.outcome_through}까지 결제된 거래 중 관측 기간이 확보된{" "}
              {count(cancellation.eligible_count)}건을 집계했습니다. 관측 기간 미충족{" "}
              {count(cancellation.excluded_count)}건은 제외했습니다.
            </p>
            <ReportMetrics
              items={[
                { label: "취소 건수", value: `${count(cancellation.canceled_count)}건` },
                { label: "건수 취소율", value: share(cancellation.cancel_count_rate, ratio) },
                { label: "금액 취소율", value: share(cancellation.cancel_amount_rate, ratio) },
                { label: "평균 취소 소요시간", value: days(cancellation.cancel_elapsed_days) },
              ]}
            />
          </Section>
          <Section title="서비스 완료 현황">
            <p className="report-meta">
              {data.outcome_through}까지 결제된 유효 거래 {count(service.valid_count)}건 기준
            </p>
            <ReportMetrics
              items={[
                { label: "완료 확인", value: `${count(service.completed_count)}건` },
                { label: "완료 미확인", value: `${count(service.unconfirmed_count)}건` },
                { label: "완료율", value: share(service.completion_rate, ratio) },
                { label: "평균 완료 소요시간", value: days(service.completion_elapsed_days) },
              ]}
            />
          </Section>
        </>
      ) : (
        <Section title="취소·서비스 완료 현황">
          <p>집계할 수 있는 완료 일자의 결제 내역이 없습니다.</p>
        </Section>
      )}
      <Section title="플랫폼 매출 집중도">
        <p className="report-meta">
          조회 범위에 포함된 플랫폼 {count(platform.platform_count)}곳 기준
        </p>
        <ReportMetrics
          items={[1, 3, 5].map((rank) => ({
            label: `상위 ${rank}개 플랫폼 매출 비중`,
            value:
              platform.platform_count >= rank ? share(platform[`top${rank}_share`], ratio) : "—",
          }))}
        />
      </Section>
    </>
  );
}

export default function PaymentDetailStatistics({ result, section, Section, Table, format }) {
  if (result?.status !== "READY" || !result.data) {
    const message =
      result?.status === "NO_DATA"
        ? "조회 기간에 결제 내역이 없습니다."
        : result?.reason === "ROW_LIMIT"
          ? "결제 상세 통계의 조회 한도를 넘었습니다. 기간을 줄여 다시 조회해 주세요."
          : "결제 상세 통계를 불러올 수 없습니다.";
    return (
      <Section title="결제 상세 통계">
        <p>{message}</p>
      </Section>
    );
  }
  const props = { data: result.data, Section, Table, format };
  if (section === "methods") return <EasyPayDetails {...props} />;
  if (section === "time-region") return <PaymentTimeDetails {...props} />;
  return <TransactionOutcomeDetails {...props} />;
}
