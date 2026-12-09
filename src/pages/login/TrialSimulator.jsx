/** 담당자: 김다윤 / 날짜: 2026-12-10 / 기능: 시뮬레이션 그래프의 날짜·금액 라벨 간격과 축 여백을 확보해 겹침과 잘림을 방지합니다. */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 공개 체험의 금액 표에 공통 숫자 열 정렬을 적용합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 도입 전 체험 본문으로, 업종·은행 승인 규칙·거래 데이터(업종 예시 또는 올린 엑셀·CSV와 열 맞추기)·체험 기간을 골라 플랫폼 입장의 도입 효과(정산 결과·수수료 입금 일정·역할·은행 보관 잔액, 펼쳐 보는 지급 일정·예시 거래)를 보여 주고 도입 신청을 받습니다.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import OnboardingApplyModal from "./OnboardingApplyModal.jsx";
import { FIELDS, MAX_ROWS, readTradeFile, toDateTime, toTrades } from "./trialFile.js";

const API = "/api/public/trial";
const INDUSTRY_LOOK = {
  AIR: { icon: "✈️", desc: "항공권 · 탑승 완료 후 지급", item: "항공권", done: "탑승" },
  PHM: { icon: "💊", desc: "의약품 · 배송 완료 후 지급", item: "의약품 주문", done: "배송" },
};
const STATUS = {
  PAID: ["지급", "green"],
  SHIFTED: ["주말 순연", "orange"],
  WAITING: ["지급일 대기", "blue"],
  BEFORE_USAGE: ["이용 전", "blue"],
  REFUNDED: ["이용 전 환불", "red"],
};
const SAMPLE_CSV =
  "주문번호,결제일,이용완료일,금액,취소\nORD-001,2026-12-01 10:20,2026-12-03 18:00,1000000,N\nORD-002,2026-12-02 09:00,,450000,N\nORD-003,2026-12-02 13:10,,320000,Y\n";

const num = (v) => Number(v ?? 0).toLocaleString("ko-KR");
const md = (d) => (d ? `${Number(d.slice(5, 7))}.${Number(d.slice(8, 10))}` : "—");
const mdSlash = (d) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : "—");

/** 1억 4,520만처럼 억·만 단위로 줄입니다. 1만 미만은 원 단위. */
export function eok(value) {
  const v = Math.round(Number(value ?? 0));
  if (Math.abs(v) < 10000) return `${num(v)} 원`;
  const e = Math.floor(v / 1e8);
  const m = Math.round((v % 1e8) / 1e4);
  if (!e) return `${num(m)}만`;
  return m ? `${num(e)}억 ${num(m)}만` : `${num(e)}억`;
}

/** 지급 시점 문장: "영업일 3일 후 오전 10시". */
function payoutText(rule) {
  const [h, m] = rule.payoutTime.split(":").map(Number);
  const time = `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${m ? ` ${m}분` : ""}`;
  return `${rule.dayBasis === "BUSINESS_DAY" ? "영업일" : "달력일"} ${rule.payoutDays}일 후 ${time}`;
}

export default function TrialSimulator() {
  const [rules, setRules] = useState(null);
  const [rulesError, setRulesError] = useState("");
  const [industry, setIndustry] = useState("AIR");
  const [templateId, setTemplateId] = useState(null);
  const [source, setSource] = useState("SAMPLE");
  const [weeks, setWeeks] = useState(2);
  const [table, setTable] = useState(null); // { fileName, headers, rows, mapping }
  const [mapping, setMapping] = useState({});
  const [reading, setReading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [result, setResult] = useState(null);
  const [resultKey, setResultKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    apiFetch(`${API}/rules`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.message || "정산 규칙을 불러오지 못했습니다.");
        return body;
      })
      .then((data) => {
        setRules(data);
        const first = data.industries.find((i) => i.code === "AIR") ?? data.industries[0];
        if (first) {
          setIndustry(first.code);
          setTemplateId(first.rules[0]?.templateId ?? null);
        }
      })
      .catch((e) => setRulesError(e.message));
  }, []);

  const current = rules?.industries.find((i) => i.code === industry);
  const rule = current?.rules.find((r) => r.templateId === templateId) ?? current?.rules[0];
  const look = INDUSTRY_LOOK[industry] ?? INDUSTRY_LOOK.AIR;
  const upload = useMemo(() => {
    if (!table || mapping.paidAt == null || mapping.amount == null) return null;
    return toTrades(table, mapping);
  }, [table, mapping]);
  const uploadReady = upload && upload.trades.length > 0;
  const key = `${rule?.templateId}|${source}|${weeks}|${table?.fileName ?? ""}|${JSON.stringify(mapping)}`;
  const stale = result && key !== resultKey;
  const canRun = rule && (source === "SAMPLE" || uploadReady);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-06
   * 기능: 고른 규칙·데이터로 서버에 체험 계산을 요청하고, 거절되면 서버가 알려 준 사유를 보여 줍니다.
   */
  async function run() {
    if (!canRun) return;
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch(`${API}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          source === "SAMPLE"
            ? { templateId: rule.templateId, source, weeks }
            : { templateId: rule.templateId, source: "UPLOAD", trades: upload.trades },
        ),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "정산 결과를 계산하지 못했습니다.");
      setResult(body);
      setResultKey(key);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  // 처음 들어오면 기본 조건(항공 · 예시 데이터 2주)으로 한 번 계산해 둡니다.
  useEffect(() => {
    if (rule && !started.current) {
      started.current = true;
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rule]);

  /**
   * 담당자: 최종관
   * 날짜: 2026-12-06
   * 기능: 올린 CSV·xlsx를 브라우저 안에서 표로 읽고 열 맞추기를 추측해 둡니다. 파일은 서버에 보내지 않고, 계산할 때 고른 열의 값만 보냅니다.
   */
  async function pickFile(file) {
    setUploadError("");
    if (!file) return;
    setReading(true);
    try {
      const next = await readTradeFile(file);
      setTable(next);
      setMapping(next.mapping);
      setSource("UPLOAD");
    } catch (e) {
      setTable(null);
      setMapping({});
      setUploadError(e.message);
    } finally {
      setReading(false);
    }
  }

  const step = applied ? 4 : applying ? 4 : result && !stale ? 3 : 2;

  return (
    <div className="trialx">
      <div className="trialx-privacy">🔒 실제 정산과 분리 · 입력한 데이터는 저장하지 않습니다</div>
      <StepBar step={step} done={applied} />

      {rulesError && <div className="trialx-alert">{rulesError}</div>}

      <div className="trialx-grid">
        <section className="trialx-card trialx-cond">
          <h2>체험 조건</h2>
          <p className="sub">은행이 승인한 업종 정산 규칙을 그대로 적용합니다.</p>

          <div className="trialx-label">업종</div>
          <div className="trialx-industries">
            {(rules?.industries ?? []).map((i) => {
              const l = INDUSTRY_LOOK[i.code] ?? { icon: "🏷️", desc: i.name };
              return (
                <button
                  key={i.code}
                  type="button"
                  className={industry === i.code ? "on" : ""}
                  onClick={() => {
                    setIndustry(i.code);
                    setTemplateId(i.rules[0]?.templateId ?? null);
                  }}
                >
                  <span className="ico">{l.icon}</span>
                  <b>{i.name}</b>
                  <small>{l.desc}</small>
                  {industry === i.code && <span className="tick">✓</span>}
                </button>
              );
            })}
          </div>

          {current && current.rules.length > 1 && (
            <div className="trialx-rule-tabs">
              {current.rules.map((r, idx) => (
                <button
                  key={r.templateId}
                  type="button"
                  className={rule?.templateId === r.templateId ? "on" : ""}
                  onClick={() => setTemplateId(r.templateId)}
                >
                  {current.name} 기준 {String.fromCharCode(65 + idx)}
                  <small>
                    {r.feeRate} % · {r.dayBasis === "BUSINESS_DAY" ? "영업일" : "달력일"}{" "}
                    {r.payoutDays}일
                  </small>
                </button>
              ))}
            </div>
          )}

          {rule && (
            <dl className="trialx-rule">
              <div>
                <dt>적용 규칙</dt>
                <dd>
                  {current.name} 정산 기준 <span className="tag">은행 승인본</span>
                </dd>
              </div>
              <div>
                <dt>정산 시작</dt>
                <dd>
                  {rule.eventLabel} 확인 {rule.confirmDays ? `${rule.confirmDays}일 후` : "시"}
                </dd>
              </div>
              <div>
                <dt>지급 시점</dt>
                <dd>{payoutText(rule)}</dd>
              </div>
              <div>
                <dt>플랫폼 수수료</dt>
                <dd>{rule.feeRate} %</dd>
              </div>
              <div>
                <dt>주말·공휴일</dt>
                <dd>다음 영업일로 순연</dd>
              </div>
            </dl>
          )}

          <div className="trialx-label">거래 데이터</div>
          <button
            type="button"
            className={`trialx-radio${source === "SAMPLE" ? " on" : ""}`}
            onClick={() => setSource("SAMPLE")}
          >
            <span className="dot" />
            <span>
              <b>업종 예시 데이터로 보기</b>
              <small>
                {current?.name ?? "업종"} 거래 {weeks}주치 · 회사명과 주문번호는 익명 처리
              </small>
            </span>
          </button>
          <button
            type="button"
            className={`trialx-radio${source === "UPLOAD" ? " on" : ""}`}
            onClick={() => setSource("UPLOAD")}
          >
            <span className="dot" />
            <span>
              <b>내 거래 파일 올리기 (엑셀·CSV)</b>
              <small>PG·관리자 화면에서 받은 xlsx·CSV · 브라우저에서만 읽고 저장 안 함</small>
            </span>
          </button>
          {source === "UPLOAD" && (
            <>
              <label
                className={`trialx-drop${table ? " has" : ""}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  pickFile(e.dataTransfer.files?.[0]);
                }}
              >
                <input
                  type="file"
                  accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => {
                    pickFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {reading
                  ? "파일을 읽는 중…"
                  : table
                    ? `📄 ${table.fileName} · ${num(table.rows.length)}줄 (다른 파일을 고르려면 누르세요)`
                    : `📄 엑셀(xlsx)·CSV 파일을 끌어다 놓거나 눌러서 고르세요 · 최대 ${num(MAX_ROWS)} 건`}
              </label>
              <a
                className="trialx-sample-link"
                href={`data:text/csv;charset=utf-8,${encodeURIComponent("﻿" + SAMPLE_CSV)}`}
                download="거래_양식_예시.csv"
              >
                양식 예시 내려받기
              </a>
              {uploadError && <div className="trialx-alert">{uploadError}</div>}
              {table && (
                <ColumnMapper
                  table={table}
                  mapping={mapping}
                  onChange={setMapping}
                  upload={upload}
                />
              )}
            </>
          )}

          {source === "SAMPLE" && (
            <div className="trialx-period">
              <div className="trialx-label row">
                체험 기간 <small>12월 1일 ~ 12월 {weeks * 7}일</small>
              </div>
              <div className="slider">
                <span>1주</span>
                <input
                  type="range"
                  min="1"
                  max="4"
                  step="1"
                  value={weeks}
                  onChange={(e) => setWeeks(Number(e.target.value))}
                  style={{ "--p": `${((weeks - 1) / 3) * 100}%` }}
                />
                <span>4주</span>
              </div>
            </div>
          )}

          {error && <div className="trialx-alert">{error}</div>}
          <button type="button" className="trialx-run" disabled={!canRun || busy} onClick={run}>
            {busy ? "계산 중…" : stale ? "바뀐 조건으로 다시 계산하기" : "도입 효과 계산하기"}
          </button>
        </section>

        <div className={`trialx-result${stale ? " stale" : ""}`}>
          {!result ? (
            <section className="trialx-card trialx-empty">
              {busy ? "도입 효과를 계산하고 있습니다…" : "조건을 고르고 도입 효과를 계산해 보세요."}
            </section>
          ) : (
            <Result result={result} look={look} />
          )}
          {result && (
            <section className="trialx-cta">
              <div>
                <b>
                  {applied
                    ? "도입 신청이 접수되었습니다"
                    : "우리 플랫폼에도 은행 정산을 붙여 보시겠어요?"}
                </b>
                <span>
                  {applied
                    ? `신청 번호 #${applied}. 은행 등록 담당자가 계약 조건을 검토하고 남겨 주신 연락처로 연락드립니다.`
                    : "회사 정보와 담당자를 남기면 은행 등록 담당자가 계약 조건을 검토하고 연락드립니다."}
                </span>
              </div>
              {!applied && (
                <button type="button" onClick={() => setApplying(true)}>
                  도입 신청하기 →
                </button>
              )}
            </section>
          )}
        </div>
      </div>

      {applying && result && (
        <OnboardingApplyModal
          result={result}
          onClose={() => setApplying(false)}
          onDone={(id) => {
            setApplied(id);
            setApplying(false);
          }}
        />
      )}
    </div>
  );
}

function StepBar({ step, done }) {
  const items = ["업종 고르기", "거래 데이터 고르기", "도입 효과 확인", "도입 신청"];
  return (
    <ol className="trialx-steps">
      {items.map((label, i) => {
        const n = i + 1;
        const state = n < step || (done && n === 4) ? "done" : n === step ? "now" : "";
        return (
          <li key={label} className={state}>
            <span className="n">{state === "done" ? "✓" : n}</span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 체험 결과를 플랫폼 입장으로 보여 줍니다. 우리 거래가 어떻게 정산되는지, 플랫폼 수수료 입금 일정, 플랫폼·은행 역할과 바로 쓰는 화면, 은행 보관 잔액을 먼저 보이고 지급 일정·예시 거래는 펼쳐 봅니다.
 */
function Result({ result, look }) {
  const { summary: s, rule, period, example } = result;
  return (
    <>
      <section className="trialx-card trialx-hero">
        <h2>도입하면 우리 거래 {num(s.orderCount)} 건은 이렇게 정산됩니다</h2>
        <p className="sub">
          은행이 승인한 {result.industryName} 정산 규칙(수수료 {rule.feeRate} % · {rule.eventLabel}{" "}
          후 {rule.payoutDays}
          {rule.dayBasis === "BUSINESS_DAY" ? "영업일" : "일"})을 그대로 적용한 결과입니다.
        </p>
        <div className="trialx-hero-kpis">
          <div className="main">
            <span>체험 기간 거래</span>
            <b>{num(s.orderCount)} 건</b>
            <small>
              {eok(s.orderAmount)} 원 · {period.weeks}주
            </small>
          </div>
          <div>
            <span>입점사 지급</span>
            <b>{num(s.payoutCount)} 건</b>
            <small>
              {look.done} 완료 후 지급일 {rule.payoutTime}
            </small>
          </div>
          <div>
            <span>이용 전 환불</span>
            <b>{num(s.refundCount)} 건</b>
            <small>은행 보관금에서 고객에게</small>
          </div>
          <div>
            <span>아직 이용 전 (보관 중)</span>
            <b>{num(s.beforeUsageCount)} 건</b>
            <small>{look.done}하면 규칙대로 지급</small>
          </div>
        </div>
      </section>

      <section className="trialx-card">
        <div className="trialx-card-head">
          <div>
            <h2>플랫폼 수수료, 이렇게 들어옵니다</h2>
            <p className="sub">
              입점사에 지급하는 날, 수수료가 플랫폼 계좌로 함께 입금됩니다. 날짜별 입금액과 누적
              수입을 미리 볼 수 있습니다.
            </p>
          </div>
          <div className="legend">
            <span className="fee">날짜별 수수료 입금</span>
            <span className="cum">누적</span>
          </div>
        </div>
        <div className="trialx-fee-kpis">
          <div>
            <span>체험 기간 수수료 수입</span>
            <b className="purple">{eok(s.platformFee)} 원</b>
          </div>
          <div>
            <span>입금 횟수</span>
            <b>{num(s.feeDepositCount)}회</b>
          </div>
          <div>
            <span>결제 → 수수료 입금 평균</span>
            <b>{s.avgDaysToPayout ? `${s.avgDaysToPayout}일` : "—"}</b>
          </div>
        </div>
        <FeeChart days={result.days} />
        {s.laterPayoutCount > 0 && (
          <p className="trialx-note">
            그래프 뒤에 지급되는 {num(s.laterPayoutCount)} 건의 수수료는 합계에만 들어 있습니다.
          </p>
        )}
      </section>

      <div className="trialx-row2 wide-left">
        <section className="trialx-card">
          <h2>역할은 이렇게 나뉩니다</h2>
          <p className="sub">
            입점사와 고객은 지금처럼 플랫폼이 맡고, 판매대금의 보관과 지급은 은행이 맡습니다.
          </p>
          <div className="trialx-roles">
            <div className="platform">
              <h3>🧑‍💼 플랫폼</h3>
              <ul>
                <li>입점사 모집·계약·관리</li>
                <li>상품 판매와 고객 응대</li>
                <li>거래·이용 완료({look.done}) 정보 전달</li>
                <li>수수료·지급 주기 승인 요청</li>
              </ul>
            </div>
            <div className="bank">
              <h3>🏦 은행 (우리두리정산)</h3>
              <ul>
                <li>결제 대금을 에스크로에 보관</li>
                <li>이용 완료 건을 규칙대로 계산</li>
                <li>판매대금·플랫폼 수수료 지급</li>
                <li>이용 전 취소 환불·이력 기록</li>
              </ul>
            </div>
          </div>
          <div className="trialx-label">도입하면 바로 쓰는 화면</div>
          <div className="trialx-screens">
            <div>
              <b>플랫폼 운영자 화면</b>
              <span>거래·정산 현황, 입점사별 정산 명세 조회</span>
            </div>
            <div>
              <b>입점사 정산 화면</b>
              <span>정산 예정·명세서·지급 계좌 확인</span>
            </div>
            <div>
              <b>정산 문의</b>
              <span>플랫폼·입점사 문의에 은행이 답변</span>
            </div>
          </div>
        </section>

        <section className="trialx-card">
          <h2>판매대금은 은행에 따로 보관됩니다</h2>
          <p className="sub">
            결제됐지만 아직 지급 전인 판매대금은 은행 에스크로가 따로 보관합니다.
          </p>
          {s.maxHeld > 0 ? (
            <>
              <div className="trialx-held">최대 {eok(s.maxHeld)} 원</div>
              <p className="trialx-note">
                체험 기간 중 은행에 보관된 판매대금이 가장 많았던 날 ({md(s.maxHeldDate)})
              </p>
              <HeldSpark days={result.days} />
            </>
          ) : (
            <p className="trialx-note">보관된 판매대금이 없습니다.</p>
          )}
          <p className="trialx-held-text">
            판매대금이 플랫폼 계좌와 섞이지 않고 은행에 따로 있다는 점을, 입점사를 모을 때 그대로
            설명할 수 있습니다.
          </p>
          <p className="trialx-note">
            ※ 판매대금 별도 관리 관련 규정은 도입 상담 때 은행 담당자가 안내합니다.
          </p>
        </section>
      </div>

      <details className="trialx-fold">
        <summary>
          <b>날짜별 입점사 지급 일정</b>
          <small>· 주말·공휴일 순연 포함 · 거래 한 건 따라가 보기</small>
        </summary>
        <div className="trialx-fold-body">
          <section className="trialx-card">
            <div className="trialx-card-head">
              <div>
                <h2>날짜별로 이렇게 들어갑니다</h2>
                <p className="sub">
                  고객이 낸 돈은 은행이 보관하다가, 이용이 끝난 건만 규칙대로 나눠 보냅니다.
                  {s.shiftedCount > 0 &&
                    ` 주말·휴일에 걸린 ${num(s.shiftedCount)} 건은 다음 영업일에 지급됩니다.`}
                </p>
              </div>
              <div className="legend">
                <span className="seller">입점사 지급</span>
                <span className="fee">플랫폼 수수료</span>
              </div>
            </div>
            <PayoutChart days={result.days} periodEnd={period.end} />
          </section>

          <div className="trialx-row2">
            <section className="trialx-card">
              <h2>거래 한 건을 따라가 보면</h2>
              {example ? (
                <>
                  <p className="sub">
                    예시 · {look.item} {num(example.amount)} 원
                  </p>
                  <ol className="trialx-flow">
                    <li>
                      <i>💳</i>
                      <b>{mdSlash(example.paidDate)} 결제</b>
                      <small>고객 → PG</small>
                    </li>
                    <li className="bank">
                      <i>🏦</i>
                      <b>은행 보관</b>
                      <small>에스크로</small>
                    </li>
                    <li>
                      <i>{look.icon}</i>
                      <b>
                        {mdSlash(example.completedDate)} {look.done}
                      </b>
                      <small>이용 완료</small>
                    </li>
                    <li>
                      <i>🧮</i>
                      <b>정산 계산</b>
                      <small>수수료 {rule.feeRate} %</small>
                    </li>
                    <li>
                      <i>✅</i>
                      <b>{mdSlash(example.payoutDate)} 지급</b>
                      <small>
                        {rule.payoutDays}
                        {rule.dayBasis === "BUSINESS_DAY" ? "영업일" : "일"} 후 {example.payoutTime}
                      </small>
                    </li>
                  </ol>
                  <table className="trialx-table split">
                    <thead>
                      <tr>
                        <th>받는 곳</th>
                        <th className="num">금액</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>입점사 판매대금</td>
                        <td className="num" data-quantity="true">
                          <b>{num(example.sellerAmount)} 원</b>
                        </td>
                      </tr>
                      <tr>
                        <td data-quantity="true">플랫폼 수수료 ({rule.feeRate} %)</td>
                        <td className="num" data-quantity="true">
                          {num(example.platformFee)} 원
                        </td>
                      </tr>
                      <tr>
                        <td>PG 수수료</td>
                        <td className="num" data-quantity="true">
                          {num(example.pgFee)} 원
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </>
              ) : (
                <p className="sub">체험 기간 안에 이용이 끝난 거래가 없어 지급 예시가 없습니다.</p>
              )}
            </section>

            <div />
          </div>
        </div>
      </details>

      <details className="trialx-fold">
        <summary>
          <b>예시 거래 결과</b>
          <small>
            · {num(s.orderCount)} 건 중 상태별 {num(result.rows.length)} 건
          </small>
        </summary>
        <div className="trialx-fold-body">
          <section className="trialx-card">
            <h2>예시 거래 결과</h2>
            <p className="sub">{num(s.orderCount)} 건 중 일부 · 상태별로 다르게 처리됩니다</p>
            <table className="trialx-table rows">
              <thead>
                <tr>
                  <th>주문</th>
                  <th>이용일</th>
                  <th>지급일</th>
                  <th className="num">입점사 지급</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => {
                  const status =
                    r.status === "PAID" && r.payoutDate > period.end ? "WAITING" : r.status;
                  const [label, tone] = STATUS[status];
                  return (
                    <tr key={r.orderId}>
                      <td>{r.orderId}</td>
                      <td>{md(r.completedDate)}</td>
                      <td>{md(r.payoutDate)}</td>
                      <td className="num" data-quantity="true">
                        {r.payoutDate ? num(r.sellerAmount) : r.status === "REFUNDED" ? "0" : "—"}
                      </td>
                      <td>
                        <span className={`pill ${tone}`}>{label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      </details>
    </>
  );
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 날짜별 입점사 지급과 플랫폼 수수료를 쌓은 막대로 그리고, 주말·휴일 칸은 회색 "주말"로, 주말 바로 뒤 영업일에 순연 건이 있으면 "주말분 순연"으로 표시합니다.
 */
function PayoutChart({ days, periodEnd }) {
  const dateInterval = Math.max(1, Math.ceil(days.length / 12));
  const [hover, setHover] = useState(null);
  const view = useMemo(() => {
    const max = Math.max(1, ...days.map((d) => d.sellerAmount + d.platformFee));
    const raw = max / 3;
    const pow = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((v) => v >= raw);
    return { top: step * 3, step };
  }, [days]);
  const W = 1000;
  const H = 220;
  const left = 84;
  const bottom = 30;
  const plotH = H - bottom - 14;
  const slot = (W - left - 8) / days.length;
  const barW = Math.min(52, slot * 0.72);
  const y = (v) => 14 + plotH - (v / view.top) * plotH;
  const endIdx = days.findIndex((d) => d.date === periodEnd);

  return (
    <div className="trialx-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="날짜별 입점사 지급과 플랫폼 수수료">
        {[1, 2, 3].map((k) => (
          <g key={k}>
            <line
              x1={left}
              x2={W - 8}
              y1={y(view.step * k)}
              y2={y(view.step * k)}
              className="grid"
            />
            <text x={left - 8} y={y(view.step * k) + 4} textAnchor="end" className="axis">
              {eok(view.step * k)}
            </text>
          </g>
        ))}
        {endIdx >= 0 && endIdx < days.length - 1 && (
          <g>
            <line
              x1={left + slot * (endIdx + 1)}
              x2={left + slot * (endIdx + 1)}
              y1={8}
              y2={14 + plotH}
              className="end"
            />
            <text x={left + slot * (endIdx + 1) + 6} y={20} className="end-label">
              체험 기간 이후 지급
            </text>
          </g>
        )}
        {days.map((d, i) => {
          const cx = left + slot * i + slot / 2;
          const x = cx - barW / 2;
          const seller = d.sellerAmount;
          const total = seller + d.platformFee;
          const label = md(d.date);
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={left + slot * i} y={8} width={slot} height={plotH + 6} fill="transparent" />
              {d.weekend ? (
                <>
                  <rect x={x} y={14} width={barW} height={plotH} rx="4" className="weekend" />
                  <text x={cx} y={14 + plotH / 2} textAnchor="middle" className="weekend-label">
                    주말
                  </text>
                </>
              ) : (
                total > 0 && (
                  <>
                    <rect
                      x={x}
                      y={y(seller)}
                      width={barW}
                      height={plotH + 14 - y(seller)}
                      rx="3"
                      className="seller"
                    />
                    <rect
                      x={x}
                      y={y(total) - 2}
                      width={barW}
                      height={Math.max(4, y(seller) - y(total))}
                      rx="3"
                      className="fee"
                    />
                    {d.shiftedCount > 0 && days[i - 1]?.weekend && (
                      <text x={cx} y={y(total) - 10} textAnchor="middle" className="shift-label">
                        주말분 순연
                      </text>
                    )}
                  </>
                )
              )}
              <text
                x={cx}
                y={H - 8}
                textAnchor="middle"
                className={`axis${d.weekend ? " red" : ""}`}
              >
                {i % dateInterval === 0 ? label : ""}
              </text>
            </g>
          );
        })}
      </svg>
      {hover != null && !days[hover].weekend && (
        <div
          className="trialx-tip"
          style={{ left: `${((left + slot * hover + slot / 2) / W) * 100}%` }}
        >
          <b>
            {md(days[hover].date)} 지급 {num(days[hover].count)} 건
          </b>
          <span>입점사 {num(days[hover].sellerAmount)} 원</span>
          <span>플랫폼 수수료 {num(days[hover].platformFee)} 원</span>
          {days[hover].shiftedCount > 0 && (
            <span>주말·휴일 순연 {num(days[hover].shiftedCount)} 건</span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 올린 파일의 열을 결제일·금액·이용완료일·취소·주문번호에 맞추는 상자로, 자동으로 추측한 열을 보여 주고 바꿀 수 있게 하며 읽은 건수·뺀 줄과 첫 거래 미리보기를 보여 줍니다.
 */
/** 열 미리보기 값. 소수점이 있는 엑셀 날짜 일련번호는 날짜로 보여 줍니다. */
function preview(value) {
  if (typeof value === "number" && !Number.isInteger(value) && value > 20000 && value < 80000)
    return toDateTime(value);
  return String(value ?? "").slice(0, 18);
}

function ColumnMapper({ table, mapping, onChange, upload }) {
  const first = upload?.trades[0];
  const missing = FIELDS.filter((f) => f.required && mapping[f.key] == null);
  return (
    <div className="trialx-mapper">
      <div className="head">
        <b>열 맞추기</b>
        <small>파일의 어느 열이 어떤 값인지 확인해 주세요</small>
      </div>
      {FIELDS.map((f) => (
        <label key={f.key}>
          <span>
            {f.label}
            {f.required && <em>필수</em>}
          </span>
          <select
            value={mapping[f.key] ?? ""}
            onChange={(e) =>
              onChange({
                ...mapping,
                [f.key]: e.target.value === "" ? undefined : Number(e.target.value),
              })
            }
          >
            <option value="">{f.required ? "열을 골라 주세요" : "없음"}</option>
            {table.headers.map((h, i) => (
              <option key={i} value={i}>
                {h} — 예: {preview(table.rows[0]?.[i]) || "빈칸"}
              </option>
            ))}
          </select>
          {f.hint && mapping[f.key] == null && <small>{f.hint}</small>}
        </label>
      ))}
      {missing.length > 0 ? (
        <div className="trialx-alert">
          {missing.map((f) => f.label).join("·")} 열을 골라 주세요.
        </div>
      ) : upload && upload.trades.length === 0 ? (
        <div className="trialx-alert">
          고른 열로 읽을 수 있는 거래가 없습니다. 결제일·금액 열이 맞는지 확인해 주세요.
        </div>
      ) : (
        upload && (
          <div className="summary">
            <b>거래 {upload.trades.length.toLocaleString("ko-KR")} 건을 계산에 씁니다.</b>
            {upload.skipped.length > 0 && (
              <span>
                결제일·금액을 읽지 못한 {upload.skipped.length.toLocaleString("ko-KR")}줄은 뺐습니다
                (머리말 아래 {upload.skipped.slice(0, 3).join(", ")}번째 줄 등).
              </span>
            )}
            {first && (
              <span>
                첫 거래: 결제 {first.paidAt} · {first.amount.toLocaleString("ko-KR")} 원 · 이용 완료{" "}
                {first.completedAt ?? "전"}
                {first.canceled ? " · 취소" : ""}
              </span>
            )}
          </div>
        )
      )}
    </div>
  );
}

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 날짜별 플랫폼 수수료 입금액을 막대로, 누적 수수료 수입을 점선으로 그리고 주말·휴일 칸은 회색으로 표시합니다.
 */
function FeeChart({ days }) {
  const dateInterval = Math.max(1, Math.ceil(days.length / 12));
  const peakIndex = days.reduce(
    (best, d, i) => (d.platformFee > (days[best]?.platformFee ?? 0) ? i : best),
    0,
  );
  const view = useMemo(() => {
    const nice = (raw) => {
      const pow = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
      return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((v) => v >= raw);
    };
    const max = Math.max(1, ...days.map((d) => d.platformFee));
    let cum = 0;
    const cums = days.map((d) => (cum += d.platformFee));
    return { step: nice(max / 3), cstep: nice(Math.max(1, cum) / 3), cums };
  }, [days]);
  const W = 1000;
  const H = 220;
  const left = 74;
  const right = 120;
  const top = 26;
  const bottom = 30;
  const plotH = H - top - bottom;
  const slot = (W - left - right) / days.length;
  const barW = Math.min(46, slot * 0.6);
  const y = (v) => top + plotH - (v / (view.step * 3)) * plotH;
  const yc = (v) => top + plotH - (v / (view.cstep * 3)) * plotH;
  const cx = (i) => left + slot * i + slot / 2;
  const last = days.length - 1;
  const total = view.cums[last] ?? 0;
  return (
    <div className="trialx-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="날짜별 플랫폼 수수료 입금과 누적 수입">
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <line
              x1={left}
              x2={W - right}
              y1={y(view.step * k)}
              y2={y(view.step * k)}
              className="grid"
            />
            <text x={left - 8} y={y(view.step * k) + 4} textAnchor="end" className="axis">
              {k ? eok(view.step * k) : "0"}
            </text>
            <text x={W - right + 8} y={yc(view.cstep * k) + 4} className="axis cum">
              {k ? eok(view.cstep * k) : "0"}
            </text>
          </g>
        ))}
        {days.map((d, i) => (
          <g key={d.date}>
            <title>
              {md(d.date)} · 수수료 {num(d.platformFee)} 원 · 누적 {num(view.cums[i])} 원
            </title>
            {d.weekend && (
              <>
                <rect
                  x={cx(i) - barW / 2}
                  y={top}
                  width={barW}
                  height={plotH}
                  rx="4"
                  className="weekend"
                />
                <text x={cx(i)} y={top + plotH / 2} textAnchor="middle" className="weekend-label">
                  주말
                </text>
              </>
            )}
            {d.platformFee > 0 && (
              <>
                <rect
                  x={cx(i) - barW / 2}
                  y={y(d.platformFee)}
                  width={barW}
                  height={top + plotH - y(d.platformFee)}
                  rx="4"
                  className="fee"
                />
                {i === peakIndex && (
                  <text
                    x={cx(i)}
                    y={y(d.platformFee) - 6}
                    textAnchor="middle"
                    className="fee-label"
                  >
                    {eok(d.platformFee)}
                  </text>
                )}
              </>
            )}
            <text
              x={cx(i)}
              y={H - 8}
              textAnchor="middle"
              className={`axis${d.weekend ? " red" : ""}`}
            >
              {i % dateInterval === 0 ? md(d.date) : ""}
            </text>
          </g>
        ))}
        <polyline
          points={view.cums.map((v, i) => `${cx(i)},${yc(v)}`).join(" ")}
          className="cum-line"
        />
        {total > 0 && <circle cx={cx(last)} cy={yc(total)} r="4" className="cum-dot" />}
      </svg>
    </div>
  );
}

/** 날짜별 은행 보관 잔액을 작은 면적 그래프로 그립니다. */
function HeldSpark({ days }) {
  const W = 300;
  const H = 80;
  const max = Math.max(1, ...days.map((d) => d.heldAmount));
  const step = days.length > 1 ? (W - 16) / (days.length - 1) : 0;
  const pts = days
    .map((d, i) => `${8 + step * i},${H - 6 - (d.heldAmount / max) * (H - 16)}`)
    .join(" ");
  return (
    <svg
      className="trialx-spark"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="날짜별 은행 보관 잔액"
    >
      <polygon points={`8,${H - 6} ${pts} ${8 + step * (days.length - 1)},${H - 6}`} />
      <polyline points={pts} />
    </svg>
  );
}
