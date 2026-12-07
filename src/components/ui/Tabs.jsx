/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 역할별 내부 탭에 공통 선택 상태와 키보드 탐색을 제공합니다.
 */
import { useRef } from "react";

export default function Tabs({
  items,
  value,
  onChange,
  label,
  level = "primary",
  className = "",
  idPrefix,
  panelId,
  renderLabel,
  getTabRef,
}) {
  const buttons = useRef([]);
  const normalized = items.map((item) =>
    Array.isArray(item) ? { value: item[0], label: item[1] } : item,
  );
  const enabled = normalized
    .map((item, index) => (!item.disabled ? index : -1))
    .filter((index) => index >= 0);
  const move = (event, index) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key) || !enabled.length) return;
    event.preventDefault();
    const position = enabled.indexOf(index);
    const next =
      event.key === "Home"
        ? enabled[0]
        : event.key === "End"
          ? enabled.at(-1)
          : enabled[
              (position + (event.key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length
            ];
    onChange(normalized[next].value);
    buttons.current[next]?.focus();
  };

  return (
    <div
      className={`ui-tabs ui-tabs--${level} ${className}`.trim()}
      role="tablist"
      aria-label={label}
    >
      {normalized.map((item, index) => (
        <button
          key={item.value}
          ref={(element) => {
            buttons.current[index] = element;
            getTabRef?.(item.value, element);
          }}
          id={idPrefix ? `${idPrefix}-${item.value}` : undefined}
          type="button"
          role="tab"
          aria-selected={value === item.value}
          aria-controls={panelId}
          tabIndex={value === item.value ? 0 : -1}
          disabled={item.disabled}
          onClick={() => onChange(item.value)}
          onKeyDown={(event) => move(event, index)}
        >
          {renderLabel ? renderLabel(item) : item.label}
        </button>
      ))}
    </div>
  );
}
