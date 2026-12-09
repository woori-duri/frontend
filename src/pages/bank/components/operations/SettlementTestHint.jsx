/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 테스트 안내의 남은 시간을 표시하고 5초 후 자동으로 닫으며 강조 영역과 겹침을 방지합니다.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { testOverlayLayout } from "../../../../utils/testOverlayLayout.js";
import Icon from "../../../../components/ui/Icon.jsx";

function TestOverlay({ onClose }) {
  const id = useId();
  const [area, setArea] = useState(null);
  const [remaining, setRemaining] = useState(5);
  const closeButton = useRef(null);
  const notice = useRef(null);
  const [layout, setLayout] = useState(null);

  useLayoutEffect(() => {
    function measure() {
      const bounds = document
        .querySelector(".settlement-operations .demo-panel")
        ?.getBoundingClientRect();
      if (!bounds) return;
      const left = Math.max(8, bounds.left - 6);
      const top = Math.max(8, bounds.top - 6);
      const nextArea = {
        left,
        top,
        width: Math.max(0, Math.min(bounds.right + 6, innerWidth - 8) - left),
        height: Math.max(0, Math.min(bounds.bottom + 6, innerHeight - 8) - top),
      };
      setArea(nextArea);
      setLayout(
        testOverlayLayout(
          nextArea,
          notice.current?.getBoundingClientRect().height ?? 260,
          innerHeight,
        ),
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    const panel = document.querySelector(".settlement-operations .demo-panel");
    if (panel) observer.observe(panel);
    if (notice.current) observer.observe(notice.current);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, []);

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
      <svg className="settlement-test-dimmer" width="100%" height="100%" aria-hidden="true">
        <defs>
          <mask id={`${id}-mask`}>
            <rect width="100%" height="100%" fill="white" />
            {area && layout?.spotlight && (
              <rect
                x={area.left}
                y={area.top}
                width={area.width}
                height={area.height}
                rx="14"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(22, 15, 25, .78)" mask={`url(#${id}-mask)`} />
        {area && layout?.spotlight && (
          <rect
            x={area.left}
            y={area.top}
            width={area.width}
            height={area.height}
            rx="14"
            fill="none"
            stroke="#f9a8d4"
            strokeWidth="3"
            strokeDasharray="8 5"
          />
        )}
      </svg>
      <div
        ref={notice}
        className="settlement-test-overlay-copy"
        style={layout ? { top: layout.top, transform: "none" } : undefined}
      >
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
          <Icon name="info" size={40} />
        </span>
      </button>
      {open && <TestOverlay onClose={close} />}
    </span>
  );
}
