/**
 * 담당자: 최윤하
 * 날짜: 2026-12-01
 * 기능: 종합 분석의 각 지표와 분석 영역에 데이터 출처 상태를 표시합니다.
 */
import { useMemo, useState } from "react";
import { displayDimension, reportDimensions } from "./reportData.js";
import SourceBadge from "./SourceBadge.jsx";

const menus = [
  ["summary", "전체 요약"],
  ["payments", "결제·취소"],
  ["business", "업종·기업"],
  ["methods", "카드·결제수단"],
  ["time", "시간대"],
  ["settlement", "정산·입금"],
  ["cross", "교차 분석"],
];
const grains = [
  ["day", "일별"],
  ["week", "주별"],
  ["month", "월별"],
  ["quarter", "분기별"],
];
const won = (value) =>
  value == null
    ? "산출 불가"
    : `${new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 }).format(value)}원`;
const count = (value) =>
  value == null ? "산출 불가" : `${new Intl.NumberFormat("ko-KR").format(value)}건`;
const percent = (value) => (value == null ? "산출 불가" : `${(value * 100).toFixed(1)}%`);
const signedPercent = (value) =>
  value == null ? "산출 불가" : `${value > 0 ? "+" : ""}${percent(value)}`;
const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] ?? 0), 0);

function Panel({ title, note, children, className = "", status = "mock" }) {
  return (
    <section className={`report-v2-panel ${className}`}>
      <div className="report-v2-panel-head">
        <div>
          <h3>{title}</h3>
          {note && <p>{note}</p>}
        </div>
        <SourceBadge status={status} />
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, note, accent = false, status = "mock" }) {
  return (
    <div className={`report-v2-metric ${accent ? "is-accent" : ""}`}>
      <div className="report-metric-heading">
        <span>{label}</span>
        <SourceBadge status={status} />
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function Table({ columns, rows, empty = "해당 조건의 데이터가 없습니다." }) {
  const [sort, setSort] = useState(null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    return [...rows].sort((a, b) => {
      const left = a[sort.key],
        right = b[sort.key];
      const difference =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left ?? "").localeCompare(String(right ?? ""), "ko");
      return sort.desc ? -difference : difference;
    });
  }, [rows, sort]);
  if (!rows.length) return <p className="report-v2-empty">{empty}</p>;
  return (
    <div className="report-v2-table-scroll">
      <table className="report-v2-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={column.numeric ? "is-number" : ""}>
                <button
                  type="button"
                  onClick={() =>
                    setSort((current) => ({
                      key: column.key,
                      desc: current?.key === column.key ? !current.desc : Boolean(column.numeric),
                    }))
                  }
                >
                  {column.label}
                  <span aria-hidden="true">
                    {sort?.key === column.key ? (sort.desc ? " ↓" : " ↑") : " ↕"}
                  </span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, index) => (
            <tr key={row.key ?? JSON.stringify(row.values) ?? index}>
              {columns.map((column) => (
                <td key={column.key} className={column.numeric ? "is-number" : ""}>
                  {column.render ? column.render(row[column.key], row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const dateLabel = (date) => date?.slice(5) ?? "";
function SeriesChart({ rows, measure = "approved_amount", unit = "원", type = "bar" }) {
  if (!rows.length) return <p className="report-v2-empty">표시할 추이가 없습니다.</p>;
  const width = 760,
    height = 260,
    left = 66,
    top = 24,
    right = 18,
    bottom = 42;
  const plotWidth = width - left - right,
    plotHeight = height - top - bottom;
  const max = Math.max(1, ...rows.map((row) => row[measure] ?? 0));
  const tick = (value) =>
    unit === "원"
      ? `${Math.round(value / 10000).toLocaleString("ko-KR")}만`
      : Math.round(value).toLocaleString("ko-KR");
  const x = (index) => left + ((index + 0.5) * plotWidth) / rows.length;
  const y = (value) => top + plotHeight * (1 - value / max);
  const points = rows.map((row, index) => `${x(index)},${y(row[measure] ?? 0)}`).join(" ");
  return (
    <div className="report-v2-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${unit} 기준 기간별 추이`}>
        {[0, 1, 2, 3, 4].map((step) => {
          const value = (max * (4 - step)) / 4;
          return (
            <g key={step}>
              <line
                x1={left}
                x2={width - right}
                y1={top + (step * plotHeight) / 4}
                y2={top + (step * plotHeight) / 4}
                className="report-v2-gridline"
              />
              <text x={left - 9} y={top + (step * plotHeight) / 4 + 4} textAnchor="end">
                {tick(value)}
              </text>
            </g>
          );
        })}
        {type === "line" ? (
          <>
            <polyline points={points} className="report-v2-line" />
            {rows.map((row, index) => (
              <circle
                key={row.date}
                cx={x(index)}
                cy={y(row[measure] ?? 0)}
                r="5"
                className="report-v2-point"
              >
                <title>{`${row.date}: ${unit === "원" ? won(row[measure]) : count(row[measure])}`}</title>
              </circle>
            ))}
          </>
        ) : (
          rows.map((row, index) => {
            const barWidth = Math.max(2, Math.min(28, plotWidth / rows.length - 2));
            return (
              <rect
                key={row.date}
                x={x(index) - barWidth / 2}
                y={y(row[measure] ?? 0)}
                width={barWidth}
                height={top + plotHeight - y(row[measure] ?? 0)}
                rx="3"
                className="report-v2-bar"
              >
                <title>{`${row.date}: ${unit === "원" ? won(row[measure]) : count(row[measure])}`}</title>
              </rect>
            );
          })
        )}
        {rows.map(
          (row, index) =>
            index % Math.max(1, Math.ceil(rows.length / 7)) === 0 && (
              <text key={row.date} x={x(index)} y={height - 14} textAnchor="middle">
                {dateLabel(row.date)}
              </text>
            ),
        )}
      </svg>
      <div className="report-v2-chart-key">
        <i />
        {measure === "approved_amount"
          ? "결제액 · 원"
          : measure === "canceled_count"
            ? "취소 건수 · 건"
            : "거래 건수 · 건"}
        <span>막대에 마우스를 올리면 날짜와 값을 확인할 수 있습니다.</span>
      </div>
    </div>
  );
}

function RankBars({ rows, dimension, limit = 6 }) {
  const visible = rows.slice(0, limit),
    max = Math.max(1, ...visible.map((row) => row.approved_amount));
  if (!visible.length) return <p className="report-v2-empty">표시할 항목이 없습니다.</p>;
  return (
    <div className="report-v2-ranks">
      {visible.map((row, index) => (
        <div className="report-v2-rank" key={`${row[dimension]}-${index}`}>
          <span className="report-v2-rank-name">
            <b>{String(index + 1).padStart(2, "0")}</b>
            {displayDimension(dimension, row[dimension])}
          </span>
          <div className="report-v2-rank-track">
            <i style={{ width: `${(100 * row.approved_amount) / max}%` }} />
          </div>
          <strong>{won(row.approved_amount)}</strong>
        </div>
      ))}
    </div>
  );
}

const amountColumns = (dimension) => [
  {
    key: dimension,
    label: reportDimensions.find(([key]) => key === dimension)?.[1] ?? "구분",
    render: (value) => displayDimension(dimension, value),
  },
  { key: "approved_amount", label: "결제액 · 원", numeric: true, render: won },
  { key: "transaction_count", label: "거래 · 건", numeric: true, render: count },
  { key: "average_payment_amount", label: "평균 결제액 · 원", numeric: true, render: won },
];

function Summary({ report, navigate }) {
  const [measure, setMeasure] = useState("approved_amount");
  const industries = report.breakdown(["industry"]),
    top = industries[0];
  const total = report.current.approved_amount;
  return (
    <div className="report-v2-content">
      <div className="report-v2-metrics">
        <Metric
          accent
          label="총 결제액"
          value={won(total)}
          note={`동일 길이 직전 기간 ${signedPercent(report.growth)}`}
        />
        <Metric
          label="총 거래 건수"
          value={count(report.current.transaction_count)}
          note="승인일 기준"
        />
        <Metric
          label="평균 결제액"
          value={won(report.current.average_payment_amount)}
          note="총 결제액 ÷ 거래 건수"
        />
        <Metric
          label="결제 취소 건수 비율"
          value={percent(report.current.cancel_count_rate)}
          note="조회 기간 승인 집단 기준"
        />
      </div>
      <div className="report-v2-grid wide">
        <Panel title="결제 흐름" note="서울 기준 승인일 · 주별 추이">
          <div className="report-v2-controls">
            <div className="report-v2-segmented" aria-label="요약 추이 지표">
              <button
                className={measure === "approved_amount" ? "active" : ""}
                onClick={() => setMeasure("approved_amount")}
              >
                결제액
              </button>
              <button
                className={measure === "transaction_count" ? "active" : ""}
                onClick={() => setMeasure("transaction_count")}
              >
                거래 건수
              </button>
            </div>
          </div>
          <SeriesChart
            rows={report.series("week")}
            measure={measure}
            unit={measure === "approved_amount" ? "원" : "건"}
            type="line"
          />
        </Panel>
        <Panel title="업종별 결제 비중" note="조회 기간 총 결제액 기준">
          <RankBars rows={industries} dimension="industry" limit={4} />
        </Panel>
      </div>
      <Panel
        title="확인할 지표"
        note="현재 시연 집계에서 계산한 값입니다. 실제 분석 인사이트가 아닙니다."
      >
        <div className="report-v2-insights">
          <button onClick={() => navigate("business")}>
            <b>업종 실적 보기</b>
            <span>
              {top
                ? `${displayDimension("industry", top.industry)} ${percent(total ? top.approved_amount / total : null)} 비중`
                : "자료 없음"}
            </span>
            <i>→</i>
          </button>
          <button onClick={() => navigate("payments")}>
            <b>결제·취소 흐름 보기</b>
            <span>직전 기간 대비 {signedPercent(report.growth)}</span>
            <i>→</i>
          </button>
          <button onClick={() => navigate("cross")}>
            <b>차원 조합 분석하기</b>
            <span>업종·플랫폼·결제수단 등 최대 4개</span>
            <i>→</i>
          </button>
        </div>
      </Panel>
    </div>
  );
}

function Payments({ report }) {
  const [grain, setGrain] = useState("day"),
    [measure, setMeasure] = useState("approved_amount");
  const series = report.series(grain);
  return (
    <div className="report-v2-content">
      <div className="report-v2-metrics compact">
        <Metric accent label="결제액" value={won(report.current.approved_amount)} note="원승인액" />
        <Metric
          label="거래 건수"
          value={count(report.current.transaction_count)}
          note="승인 건수"
        />
        <Metric label="직전 기간 대비" value={signedPercent(report.growth)} note="동일 길이 기간" />
        <Metric
          label="취소 건수 비율"
          value={percent(report.current.cancel_count_rate)}
          note="승인 집단 기준 · 환불률 아님"
        />
      </div>
      <Panel title="결제 추이" note="서울 기준 승인일 · 기간 단위의 첫날로 묶음">
        <div className="report-v2-controls">
          <div className="report-v2-segmented" aria-label="집계 간격">
            {grains.map(([key, label]) => (
              <button
                key={key}
                className={grain === key ? "active" : ""}
                onClick={() => setGrain(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="report-v2-segmented" aria-label="표시 지표">
            <button
              className={measure === "approved_amount" ? "active" : ""}
              onClick={() => setMeasure("approved_amount")}
            >
              결제액
            </button>
            <button
              className={measure === "transaction_count" ? "active" : ""}
              onClick={() => setMeasure("transaction_count")}
            >
              거래 건수
            </button>
          </div>
        </div>
        <SeriesChart
          rows={series}
          measure={measure}
          unit={measure === "approved_amount" ? "원" : "건"}
        />
      </Panel>
      <div className="report-v2-grid">
        <Panel title="취소 발생 추이" note="시연 결제의 취소일은 승인일과 동일하게 생성됨">
          <SeriesChart rows={series} measure="canceled_count" unit="건" />
        </Panel>
        <Panel title="취소 집계 기준" note="취소 완료와 환불 완료는 다른 사건입니다.">
          <div className="report-v2-facts">
            <div>
              <span>취소 건수</span>
              <strong>{count(report.current.canceled_count)}</strong>
            </div>
            <div>
              <span>취소 금액</span>
              <strong>{won(report.current.canceled_amount)}</strong>
            </div>
            <div>
              <span>실제 환불률</span>
              <strong>데이터 미확보</strong>
            </div>
          </div>
        </Panel>
      </div>
      <Panel title="기간별 상세">
        <Table
          columns={[
            { key: "date", label: "기간 시작일" },
            ...amountColumns("bucket").slice(1),
            { key: "canceled_count", label: "취소 · 건", numeric: true, render: count },
          ]}
          rows={series}
        />
      </Panel>
    </div>
  );
}

function Business({ report }) {
  const [dimension, setDimension] = useState("industry");
  const rows = report.breakdown([dimension]);
  const prior = new Map(
    report.previousBreakdown([dimension]).map((row) => [row[dimension], row.approved_amount]),
  );
  const withGrowth = rows.map((row) => ({
    ...row,
    growth: prior.get(row[dimension])
      ? (row.approved_amount - prior.get(row[dimension])) / prior.get(row[dimension])
      : null,
  }));
  return (
    <div className="report-v2-content">
      <div className="report-v2-selector">
        <label>
          분석 대상
          <select value={dimension} onChange={(event) => setDimension(event.target.value)}>
            <option value="industry">업종</option>
            <option value="platform_id">플랫폼</option>
            <option value="merchant_id">입점사</option>
          </select>
        </label>
        <span>입점사 실적은 실제 연동 시 주문 매칭이 확인된 거래만 집계합니다.</span>
      </div>
      <div className="report-v2-grid wide">
        <Panel
          title={`${reportDimensions.find(([key]) => key === dimension)?.[1]}별 결제 순위`}
          note="결제액 기준 상위 항목"
        >
          <RankBars rows={rows} dimension={dimension} limit={8} />
        </Panel>
        <Panel title="집계 요약" note="조회 기간 · 승인일 기준">
          <Metric
            accent
            label="분석 대상 수"
            value={`${rows.length}개`}
            note="시연 데이터 내 항목"
          />
          <Metric
            label="전체 결제액"
            value={won(sum(rows, "approved_amount"))}
            note="선택 조건 기준"
          />
        </Panel>
      </div>
      <Panel
        title="상세 실적"
        note="동일 길이 직전 기간 대비 성장률 · 열 제목을 눌러 정렬할 수 있습니다."
      >
        <Table
          columns={[
            ...amountColumns(dimension),
            { key: "growth", label: "성장률", numeric: true, render: signedPercent },
          ]}
          rows={withGrowth}
        />
      </Panel>
    </div>
  );
}

function Methods({ report }) {
  const sections = [
    ["payment_method", "결제수단"],
    ["card_issuer", "카드 발급사"],
    ["card_type", "신용·체크카드"],
    ["card_owner_type", "개인·법인카드"],
    ["installment_months", "할부 개월 수"],
    ["easy_pay_provider", "간편결제 제공사"],
  ];
  return (
    <div className="report-v2-content">
      <div className="report-v2-notice">
        카드 관련 비중은 확인된 카드 속성 내에서만 해석합니다. 미확인 값은 별도 행으로 유지합니다.
      </div>
      <div className="report-v2-grid">
        {sections.map(([dimension, title]) => {
          const rows = report.breakdown([dimension]);
          return (
            <Panel key={dimension} title={title} note="결제액 · 거래 건수 · 평균 결제액">
              <Table columns={amountColumns(dimension)} rows={rows} />
            </Panel>
          );
        })}
      </div>
      <Panel
        title="우리카드 결제 현황"
        note="이 서비스에서 관측한 발급사 확인 거래 기준 · 시장점유율 아님"
      >
        <div className="report-v2-facts">
          {(() => {
            const rows = report.breakdown(["card_issuer"]),
              known = rows.filter((row) => row.card_issuer !== null),
              woori = known.find((row) => row.card_issuer === "WOORI");
            return (
              <>
                <div>
                  <span>우리카드 거래</span>
                  <strong>{count(woori?.transaction_count ?? 0)}</strong>
                </div>
                <div>
                  <span>확인된 발급사 내 건수 비중</span>
                  <strong>
                    {percent(
                      known.length
                        ? (woori?.transaction_count ?? 0) / sum(known, "transaction_count")
                        : null,
                    )}
                  </strong>
                </div>
              </>
            );
          })()}
        </div>
      </Panel>
      <Panel title="업종별 우리카드 거래" note="시연 데이터의 발급사 확인 거래 중 우리카드 건수">
        <Table
          columns={[
            {
              key: "industry",
              label: "업종",
              render: (value) => displayDimension("industry", value),
            },
            { key: "transaction_count", label: "우리카드 거래 · 건", numeric: true, render: count },
            { key: "approved_amount", label: "결제액 · 원", numeric: true, render: won },
          ]}
          rows={report
            .breakdown(["industry", "card_issuer"])
            .filter((row) => row.card_issuer === "WOORI")}
        />
      </Panel>
    </div>
  );
}

function Time({ report }) {
  const weekdays = report.breakdown(["weekday"]).sort((a, b) => a.weekday - b.weekday);
  const hours = report.breakdown(["hour"]).sort((a, b) => a.hour - b.hour);
  const heat = report.breakdown(["weekday", "hour"]),
    max = Math.max(1, ...heat.map((row) => row.transaction_count));
  const lookup = new Map(heat.map((row) => [`${row.weekday}-${row.hour}`, row]));
  return (
    <div className="report-v2-content">
      <div className="report-v2-grid">
        <Panel title="요일별 거래" note="서울 기준 승인 요일 · 월요일 0">
          <Table columns={amountColumns("weekday")} rows={weekdays} />
        </Panel>
        <Panel title="시간대별 거래" note="서울 기준 승인 시각 · 0~23시">
          <Table columns={amountColumns("hour")} rows={hours} />
        </Panel>
      </div>
      <Panel
        title="요일 × 시간대"
        note="셀의 숫자는 거래 건수입니다. 색 농도는 같은 조회 범위의 상대 크기입니다."
      >
        <div className="report-v2-heat-scroll">
          <div
            className="report-v2-heat"
            style={{ gridTemplateColumns: `56px repeat(${hours.length}, minmax(34px, 1fr))` }}
          >
            <span />
            {hours.map((row) => (
              <b key={row.hour}>{row.hour}시</b>
            ))}
            {[0, 1, 2, 3, 4, 5, 6].flatMap((day) => [
              <b key={`day-${day}`}>{displayDimension("weekday", day)}</b>,
              ...hours.map((hour) => {
                const item = lookup.get(`${day}-${hour.hour}`),
                  value = item?.transaction_count ?? 0;
                return (
                  <span
                    key={`${day}-${hour.hour}`}
                    style={{ backgroundColor: `rgba(23,90,240,${0.08 + (0.82 * value) / max})` }}
                    title={`${displayDimension("weekday", day)} ${hour.hour}시: ${count(value)}`}
                  >
                    {value || "–"}
                  </span>
                );
              }),
            ])}
          </div>
        </div>
      </Panel>
    </div>
  );
}

function Settlement({ report }) {
  return (
    <div className="report-v2-content">
      <div className="report-v2-notice">
        시연 데이터에는 정산·입금 원천이 없습니다. 결제액으로 정산액이나 잔액을 추정하지 않습니다.
      </div>
      <div className="report-v2-metrics compact">
        <Metric label="정산 예정액" value="데이터 미확보" note="예정일 기준" />
        <Metric label="정산 보류액" value="데이터 미확보" note="예정일 집단의 현재 보류 상태" />
        <Metric label="지급 완료액" value="데이터 미확보" note="실제 이체 완료일 기준" />
        <Metric label="성공 입금액" value="데이터 미확보" note="입금일 기준" />
        <Metric label="현재 가용 잔액" value="데이터 미확보" note="성공 입금 집단의 현재 스냅샷" />
      </div>
      <Panel title="지표별 시간 기준">
        <div className="report-v2-facts">
          <div>
            <span>정산 예정·보류</span>
            <strong>scheduled_at · 서울 날짜</strong>
          </div>
          <div>
            <span>성공 지급</span>
            <strong>completed_at · 서울 날짜</strong>
          </div>
          <div>
            <span>성공 입금</span>
            <strong>deposited_at · 서울 날짜</strong>
          </div>
          <div>
            <span>현재 가용 잔액</span>
            <strong>입금 집단의 현재 스냅샷</strong>
          </div>
        </div>
        <p className="report-v2-footnote">
          과거 잔액 흐름이나 일별 잔액 합계로 해석하지 않습니다. 분석 API 연결 후 실제 값을
          표시합니다.
        </p>
      </Panel>
    </div>
  );
}

function Cross({ report }) {
  const [dimensions, setDimensions] = useState(["industry", "payment_method"]);
  const rows = report.breakdown(dimensions);
  const columns = [
    ...dimensions.map((dimension) => ({
      key: dimension,
      label: reportDimensions.find(([key]) => key === dimension)?.[1],
      render: (value) => displayDimension(dimension, value),
    })),
    ...amountColumns("industry").slice(1),
  ];
  const toggle = (dimension) =>
    setDimensions((current) =>
      current.includes(dimension)
        ? current.length === 1
          ? current
          : current.filter((item) => item !== dimension)
        : current.length < 4
          ? [...current, dimension]
          : current,
    );
  return (
    <div className="report-v2-content">
      <Panel title="분석 차원 선택" note="실제 statistics.py 허용 차원 · 1~4개, 중복 없음">
        <div className="report-v2-dimensions">
          {reportDimensions.map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={dimensions.includes(key)}
                disabled={!dimensions.includes(key) && dimensions.length >= 4}
                onChange={() => toggle(key)}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="report-v2-footnote">
          선택 {dimensions.length}/4 · 상단 기간·업종·플랫폼 조건을 함께 적용합니다.
        </p>
      </Panel>
      {dimensions.length === 1 && (
        <Panel title="결제액 분포">
          <RankBars rows={rows} dimension={dimensions[0]} />
        </Panel>
      )}
      <Panel title="교차 분석 결과" note={`${rows.length}개 조합 · 승인일 기준 결제액과 거래 건수`}>
        <Table columns={columns} rows={rows} />
      </Panel>
    </div>
  );
}

export default function ComprehensiveReport({ report }) {
  const [menu, setMenu] = useState("summary");
  if (!report)
    return (
      <div className="report-v2-state" role="status">
        분석 데이터를 불러오는 중입니다.
      </div>
    );
  if (report.empty)
    return (
      <div className="report-v2-state" role="status">
        선택 조건의 조회 결과가 없습니다.
      </div>
    );
  return (
    <div className="report-v2">
      <div className="report-v2-heading">
        <div>
          <span className="report-v2-eyebrow">COMPREHENSIVE ANALYTICS · DEMO</span>
          <h2>종합 분석</h2>
          <p>
            {report.period.start} ~ {report.period.end} · 서울 기준 ·{" "}
            {report.source === "demo" ? "시연 데이터" : "분석 API"}
          </p>
        </div>
        <span className="report-v2-status">{report.contract}</span>
      </div>
      <nav className="report-v2-menu" aria-label="종합 분석 세부 메뉴">
        {menus.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={menu === key ? "active" : ""}
            aria-current={menu === key ? "page" : undefined}
            onClick={() => setMenu(key)}
          >
            {label}
          </button>
        ))}
      </nav>
      {menu === "summary" && <Summary report={report} navigate={setMenu} />}
      {menu === "payments" && <Payments report={report} />}
      {menu === "business" && <Business report={report} />}
      {menu === "methods" && <Methods report={report} />}
      {menu === "time" && <Time report={report} />}
      {menu === "settlement" && <Settlement report={report} />}
      {menu === "cross" && <Cross report={report} />}
    </div>
  );
}
