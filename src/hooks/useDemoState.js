import { useEffect, useState } from "react";
import { initialData } from "../data/initialData.js";
import { initialTemplates } from "../data/templates.js";
import { initialPlatforms } from "../data/platforms.js";
import { reviewTimestamp } from "../utils/format.js";

function useDemoState() {
  const [role, setRole] = useState("은행 관리자");
  const [page, setPage] = useState("대시보드");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawer, setDrawer] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [reason, setReason] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [templateRate, setTemplateRate] = useState(10);
  const [templates, setTemplates] = useState(initialTemplates);
  const [platforms, setPlatforms] = useState(initialPlatforms);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [inquiryText, setInquiryText] = useState("");
  const [data, setData] = useState(() => {
    try {
      return { ...initialData, ...JSON.parse(localStorage.getItem("woori-safe-data") || "{}") };
    } catch {
      return initialData;
    }
  });
  useEffect(() => localStorage.setItem("woori-safe-data", JSON.stringify(data)), [data]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  const navigateRole = (nextRole) => {
    setRole(nextRole);
    setPage(nextRole === "입점자" ? "내 정산 대시보드" : "대시보드");
    setMobileOpen(false);
  };
  const navigate = (target) => {
    setPage(target);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = () => {
    setData({
      ...initialData,
      payments: initialData.payments.map((p) => ({ ...p })),
      ledger: initialData.ledger.map((l) => ({ ...l })),
    });
    setToast("모의 데이터를 처음 상태로 복원했습니다.");
  };
  const applyScenario = (scenario) => {
    let payments = initialData.payments.map((p) => ({ ...p }));
    let roundState = "승인 대기";
    if (scenario === "대사 불일치") {
      roundState = "대사 보류";
      payments = payments.map((p) => ({
        ...p,
        state: "보류",
        reason: "플랫폼 기록과 PG 명세가 10,000원 다릅니다.",
      }));
    }
    if (scenario === "잔액 부족") {
      roundState = "지급 보류";
      payments[2] = { ...payments[2], state: "보류", reason: "가용 잔액이 30,000원 부족합니다." };
    }
    if (scenario === "계좌 오류") {
      roundState = "지급 보류";
      payments[1] = {
        ...payments[1],
        state: "보류",
        reason: "한강분식 계좌 정보를 확인해 주세요.",
      };
    }
    if (scenario === "응답 단절") {
      roundState = "결과 확인 중";
      payments[1] = {
        ...payments[1],
        state: "결과 확인 중",
        reason: "응답이 늦어 실제 지급 결과를 조회하고 있습니다.",
      };
    }
    if (scenario === "중복 지급 요청") {
      roundState = "완료";
      payments = payments.map((p) => ({
        ...p,
        state: "완료",
        reason: "같은 지급 요청의 기존 결과를 반환했습니다. 돈은 다시 이동하지 않았습니다.",
      }));
    }
    if (scenario === "일부 지급 실패") {
      roundState = "부분 완료";
      payments = payments.map((p, i) => ({
        ...p,
        state: i === 2 ? "실패" : "완료",
        reason: i === 2 ? "수취 계좌 점검 후 실패 건만 다시 승인해 주세요." : undefined,
      }));
    }
    setData({
      ...initialData,
      scenario,
      roundState,
      payments,
      approved: scenario === "중복 지급 요청" || scenario === "일부 지급 실패",
      receivingBalance:
        scenario === "중복 지급 요청" ? 0 : scenario === "일부 지급 실패" ? 80000 : 200000,
    });
    setToast(`${scenario} 시나리오를 적용했습니다.`);
  };
  const approvePayments = () => {
    if (data.scenario === "대사 불일치") {
      setToast("대사 차이를 먼저 보완하고 다시 확인해 주세요.");
      return;
    }
    setData((d) => ({
      ...d,
      approved: true,
      roundState: "지급 준비",
      payments: d.payments.map((p) =>
        p.state === "완료" ? p : { ...p, state: p.state === "보류" ? p.state : "지급 준비" },
      ),
    }));
    setToast("지급 대상을 승인했습니다. 모의 이체를 실행할 수 있습니다.");
  };
  const transfer = () => {
    if (!data.approved) {
      setToast("은행 지급 승인이 먼저 필요합니다.");
      return;
    }
    if (data.scenario === "잔액 부족" || data.scenario === "계좌 오류") {
      setToast("보류 사유를 해결한 뒤 재승인이 필요합니다.");
      return;
    }
    if (data.scenario === "응답 단절") {
      setData((d) => ({
        ...d,
        transferStarted: true,
        roundState: "결과 확인 중",
        payments: d.payments.map((p, i) =>
          i === 1 ? { ...p, state: "결과 확인 중" } : { ...p, state: "완료" },
        ),
      }));
      setToast("응답이 없어 결과 확인 중입니다. 새 지급을 만들지 마세요.");
      return;
    }
    if (data.scenario === "일부 지급 실패") {
      setToast("완료 건은 유지됩니다. 봄날식당 실패 건만 재승인해 주세요.");
      return;
    }
    const ledger = [...data.ledger];
    let balance = data.receivingBalance;
    data.payments.forEach((p) => {
      if (p.state !== "완료") {
        balance -= p.amount;
        ledger.push({
          label: `${p.recipient} 지급 · ${p.id}`,
          amount: -p.amount,
          balance,
          time: "2025. 06. 18. 10:15",
        });
      }
    });
    setData((d) => ({
      ...d,
      transferStarted: true,
      roundState: "완료",
      receivingBalance: balance,
      ledger,
      payments: d.payments.map((p) => ({ ...p, state: "완료", reason: undefined })),
    }));
    setToast("3건의 모의 지급과 원장이 함께 반영되었습니다.");
  };
  const resolveIssue = () => {
    if (data.scenario === "대사 불일치") {
      setData((d) => ({
        ...d,
        scenario: "정상 지급",
        roundState: "승인 대기",
        payments: initialData.payments.map((p) => ({ ...p })),
      }));
      setToast("보완 자료를 반영해 3자 대사가 일치했습니다.");
    } else {
      setData((d) => ({
        ...d,
        scenario: "정상 지급",
        roundState: "승인 대기",
        approved: false,
        payments: d.payments.map((p) =>
          p.state === "완료" ? p : { ...p, state: "승인 대기", reason: undefined },
        ),
      }));
      setToast("문제를 해결했습니다. 미지급 건을 다시 승인해 주세요.");
    }
  };
  const confirmResult = () => {
    setData((d) => ({
      ...d,
      scenario: "정상 지급",
      roundState: "완료",
      receivingBalance: 0,
      payments: d.payments.map((p) => ({ ...p, state: "완료", reason: undefined })),
      ledger: [
        ...d.ledger,
        {
          label: "우리배달 지급 · PAY-250618-01",
          amount: -20000,
          balance: 180000,
          time: "2025. 06. 18. 10:15",
        },
        {
          label: "한강분식 지급 · PAY-250618-02",
          amount: -100000,
          balance: 80000,
          time: "2025. 06. 18. 10:15",
        },
        {
          label: "봄날식당 지급 · PAY-250618-03",
          amount: -80000,
          balance: 0,
          time: "2025. 06. 18. 10:16",
        },
      ],
    }));
    setToast("조회 결과 3건 모두 성공으로 확인했습니다.");
  };
  const closeModal = () => {
    setModal(null);
    setReason("");
  };
  const confirmModal = () => {
    if ((modal.includes("보완") || modal.includes("반려")) && !reason.trim()) {
      setToast("처리 사유를 입력해 주세요.");
      return;
    }
    const isReviewDecision = modal.includes("보완") || modal.includes("반려");
    const decision = modal.includes("반려") ? "반려" : "보완 요청";
    const pendingTemplate = templates.find((item) => item.status === "승인 대기");
    if (isReviewDecision) {
      setReviewHistory((items) => [
        {
          id: `review-${Date.now()}`,
          type: modal.includes("업종 템플릿")
            ? "업종 템플릿"
            : modal.includes("플랫폼 등록")
              ? "플랫폼 등록"
              : "지급 승인",
          target: modal.includes("업종 템플릿")
            ? `${pendingTemplate?.industry || "업종"} 템플릿`
            : modal.includes("플랫폼 등록")
              ? `${data.platformName || "신규"} 플랫폼`
              : modal.includes("하늘여행")
                ? "하늘여행 · 2025년 6월 1차 지급"
                : "우리배달 · 2025년 6월 2차 지급",
          industry: modal.includes("업종 템플릿")
            ? pendingTemplate?.industry || "미분류"
            : modal.includes("플랫폼 등록")
              ? data.platformIndustry || "미분류"
              : modal.includes("하늘여행")
                ? "여행/항공"
                : "배달",
          decision,
          reason: reason.trim(),
          processedAt: reviewTimestamp(),
        },
        ...items,
      ]);
    }
    if (modal.includes("업종 템플릿") && (modal.includes("반려") || modal.includes("보완"))) {
      setTemplates((items) =>
        items.map((item) =>
          item.status === "승인 대기"
            ? {
                ...item,
                status: decision,
                reviewNote: reason.trim(),
                reviewedAt: reviewTimestamp(),
              }
            : item,
        ),
      );
    }
    if (modal.includes("플랫폼 등록") && (modal.includes("반려") || modal.includes("보완"))) {
      setData((d) => ({
        ...d,
        platformSubmitted: false,
        platformValidated: false,
        platformReviewStatus: decision,
        platformReviewNote: reason.trim(),
      }));
    }
    setToast(`${modal} 처리가 저장되었습니다.`);
    setModal(null);
    setReason("");
  };
  return {
    role,
    setRole,
    page,
    setPage,
    mobileOpen,
    setMobileOpen,
    drawer,
    setDrawer,
    modal,
    setModal,
    toast,
    setToast,
    reason,
    setReason,
    templateName,
    setTemplateName,
    templateRate,
    setTemplateRate,
    templates,
    setTemplates,
    platforms,
    setPlatforms,
    reviewHistory,
    setReviewHistory,
    inquiryText,
    setInquiryText,
    data,
    setData,
    navigateRole,
    navigate,
    reset,
    applyScenario,
    approvePayments,
    transfer,
    resolveIssue,
    confirmResult,
    closeModal,
    confirmModal,
  };
}

export default useDemoState;
