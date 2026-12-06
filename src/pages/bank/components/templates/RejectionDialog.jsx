/**
 * 담당자: 김수아
 * 날짜: 2026-11-29
 * 기능: 승인 요청 반려 사유를 입력하는 대화상자를 표시합니다.
 */
import { useEffect, useRef, useState } from "react";
import { B, F } from "../../../../components/ui/BankControls.jsx";

export default function RejectionDialog({ onDismiss, onSubmit }) {
  const input = useRef(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    input.current.focus();
  }, []);

  return (
    <div
      className="rejection-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div
        className="ai-create-modal rejection-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rejection-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") onDismiss();
        }}
      >
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!reason.trim()) {
              setError("반려 사유를 입력하세요.");
              input.current.focus();
              return;
            }
            try {
              onSubmit(reason.trim());
            } catch {
              setError("반려 처리 중 문제가 발생했습니다. 입력 내용을 확인하고 다시 시도해주세요.");
              input.current.focus();
            }
          }}
        >
          <div className="ai-create-head">
            <div>
              <span className="chip ai">반려</span>
              <h2 id="rejection-title">반려 사유를 입력해주세요</h2>
            </div>
            <button type="button" className="icon-close" aria-label="닫기" onClick={onDismiss}>
              ×
            </button>
          </div>
          <p className="ai-create-prompt">
            <span className="ai-guidance-icon" aria-hidden="true">
              i
            </span>
            <span>입력한 사유는 작성 담당자에게 전달되고 심사 이력에 기록됩니다.</span>
          </p>
          <F label="반려 사유">
            <textarea
              ref={input}
              rows={4}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError("");
              }}
              placeholder="수정이 필요한 항목과 사유를 입력해주세요."
              aria-invalid={Boolean(error)}
              required
            />
          </F>
          {error && (
            <p className="ai-error" role="alert">
              {error}
            </p>
          )}
          <div className="ai-create-actions">
            <button type="button" className="btn" onClick={onDismiss}>
              취소
            </button>
            <B primary>반려 사유 제출</B>
          </div>
        </form>
      </div>
    </div>
  );
}
