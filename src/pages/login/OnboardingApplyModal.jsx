/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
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
 * 기능: 도입 전 체험 결과 화면에서 예비 플랫폼이 회사·담당자 연락처와 문의 내용을 적어 고른 규칙과 체험 요약을 함께 도입 신청으로 보내는 창으로, 상단 바 위에 뜨도록 화면 맨 위층에 그립니다.
 */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { eok } from "./TrialSimulator.jsx";

/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 필수 항목을 확인해 도입 신청을 보내고, 서버가 거절하면 사유를, 성공하면 신청 번호를 넘깁니다.
 */
export default function OnboardingApplyModal({ result, onClose, onDone }) {
  const [form, setForm] = useState({
    companyName: "",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    monthlyOrderCount: "",
    message: "",
  });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(event) {
    event.preventDefault();
    if (!form.companyName.trim() || !form.contactName.trim() || !form.contactEmail.trim()) {
      setError("회사명, 담당자 이름, 이메일을 입력해 주세요.");
      return;
    }
    if (!agree) {
      setError("연락을 위한 정보 수집에 동의해 주세요.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const s = result.summary;
      const response = await apiFetch("/api/public/trial/onboarding-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          contactPhone: form.contactPhone || null,
          message: form.message || null,
          monthlyOrderCount: form.monthlyOrderCount === "" ? null : Number(form.monthlyOrderCount),
          templateId: result.rule.templateId,
          trial: {
            source: result.source,
            weeks: result.period.weeks,
            orderCount: s.orderCount,
            orderAmount: s.orderAmount,
            sellerAmount: s.sellerAmount,
            platformFee: s.platformFee,
          },
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "신청을 보내지 못했습니다.");
      onDone(body.requestId);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const r = result.rule;
  return createPortal(
    <div className="trialx-modal" role="dialog" aria-modal="true" aria-label="도입 신청">
      <button type="button" className="scrim" aria-label="닫기" onClick={onClose} />
      <form className="box" onSubmit={submit}>
        <div className="head">
          <div>
            <small>4단계 · 도입 신청</small>
            <h2>우리두리정산 도입 신청</h2>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>
        <div className="picked">
          <div>
            <span>체험한 규칙</span>
            <b>
              {result.industryName} · 수수료 {r.feeRate} % ·{" "}
              {r.dayBasis === "BUSINESS_DAY" ? "영업일" : "달력일"} {r.payoutDays}일 후 지급
            </b>
          </div>
          <div>
            <span>체험 결과</span>
            <b>
              거래 {result.summary.orderCount.toLocaleString("ko-KR")} 건 ·{" "}
              {eok(result.summary.orderAmount)} → 입점사 {eok(result.summary.sellerAmount)}
            </b>
          </div>
        </div>
        <div className="fields">
          <label>
            <span>회사명 *</span>
            <input
              value={form.companyName}
              maxLength={100}
              onChange={set("companyName")}
              placeholder="예: 하늘항공"
            />
          </label>
          <label>
            <span>담당자 이름 *</span>
            <input value={form.contactName} maxLength={50} onChange={set("contactName")} />
          </label>
          <label>
            <span>이메일 *</span>
            <input
              type="email"
              value={form.contactEmail}
              maxLength={254}
              onChange={set("contactEmail")}
            />
          </label>
          <label>
            <span>연락처</span>
            <input
              value={form.contactPhone}
              maxLength={30}
              onChange={set("contactPhone")}
              placeholder="02-000-0000"
            />
          </label>
          <label className="wide">
            <span>월 예상 주문 수</span>
            <input
              type="number"
              min="0"
              value={form.monthlyOrderCount}
              onChange={set("monthlyOrderCount")}
              placeholder="예: 3000"
            />
          </label>
          <label className="wide">
            <span>
              문의 내용 <small>{form.message.length} / 1000</small>
            </span>
            <textarea
              value={form.message}
              maxLength={1000}
              onChange={set("message")}
              placeholder="도입 시기, 입점사 수, 궁금한 계약 조건 등을 적어 주세요."
            />
          </label>
        </div>
        <label className="agree">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          도입 상담 연락을 위해 회사명·담당자·연락처를 은행 등록 담당자에게 전달하는 데 동의합니다.
          (올린 거래 파일은 신청에 포함되지 않습니다)
        </label>
        {error && <div className="trialx-alert">{error}</div>}
        <div className="actions">
          <button type="button" className="ghost" onClick={onClose}>
            취소
          </button>
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "보내는 중…" : "도입 신청 보내기"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
