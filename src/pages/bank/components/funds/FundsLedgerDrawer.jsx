/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 은행 화면의 공통 스타일을 유지하는 우측 원장 패널에 제목·도구·닫기를 정렬합니다.
 */
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Button from "../../../../components/ui/Button.jsx";

export default function FundsLedgerDrawer({ title, action, onClose, children }) {
  const dialog = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const element = dialog.current;
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <dialog
      ref={dialog}
      className="funds-ledger-drawer"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        close.current();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close.current();
      }}
    >
      <div className="bank-funds funds-ledger-drawer-content">
        <header className="funds-ledger-header">
          <div>
            <span className="funds-ledger-eyebrow">계좌 상세</span>
            <h2>{title}</h2>
          </div>
          <div className="funds-ledger-actions">
            {action}
            <Button variant="secondary" onClick={onClose}>
              닫기
            </Button>
          </div>
        </header>
        <div className="funds-ledger-body">{children}</div>
      </div>
    </dialog>,
    document.querySelector(".bank-console") || document.body,
  );
}
