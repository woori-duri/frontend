/**
 * 담당자: 김다윤
 * 날짜: 2026-12-10
 * 기능: 최초 진입과 인포 버튼 클릭 모두 동일한 중앙 안내창 하나를 5초간 표시합니다.
 */
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../../../../components/ui/Icon.jsx";

function TestOverlay({ onClose }) {
  const id = useId();
  const [remaining, setRemaining] = useState(5);
  const closeButton = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const deadline = Date.now() + 5000;
    const countdown = window.setInterval(() => {
      setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 100);
    const timer = window.setTimeout(onClose, 5000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(countdown);
      document.body.style.overflow = overflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [onClose]);

  return createPortal(
    <div
      className="settlement-test-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
        if (event.key === "Tab") {
          event.preventDefault();
          closeButton.current?.focus();
        }
      }}
    >
      <div className="settlement-test-dimmer" aria-hidden="true" />
      <div className="settlement-test-overlay-copy">
        <span className="settlement-test-overlay-label">TEST ONLY</span>
        <h2 id={`${id}-title`}>테스트용 모의 실행 영역입니다.</h2>
        <p id={`${id}-description`} className="settlement-test-countdown">
          이 안내는 <strong>{remaining}초</strong> 후 자동으로 사라집니다.
        </p>
        <button ref={closeButton} type="button" onClick={onClose}>
          확인 · 닫기 ×
        </button>
      </div>
    </div>,
    document.body,
  );
}

export default function SettlementTestHint() {
  const [open, setOpen] = useState(true);
  const close = useRef(() => setOpen(false)).current;
  return (
    <span className="settlement-test-hint">
      <button
        type="button"
        className="demo-test-badge"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        테스트용{" "}
        <span className="settlement-test-info-icon" aria-hidden="true">
          <Icon name="info" size={28} />
        </span>
      </button>
      {open && <TestOverlay onClose={close} />}
    </span>
  );
}
