/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 업무 목록의 표시 개수와 데이터 범위 및 페이지 이동 컨트롤을 표시합니다.
 */
import Icon from "./Icon.jsx";
import { lastPageIndex, pageNumbers, PAGE_SIZES } from "../../utils/pagination.js";

export function PageSizeSelect({ value, onChange, disabled }) {
  return (
    <label className="pagination-size">
      <span>표시 개수</span>
      <select
        aria-label="페이지당 표시 개수"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        disabled={disabled}
      >
        {PAGE_SIZES.map((size) => (
          <option value={size} key={size}>
            {size} 개
          </option>
        ))}
      </select>
    </label>
  );
}

function PageEdge({ label, onClick, disabled, reverse, double }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={reverse ? "pagination-reverse" : undefined}
    >
      <Icon name={double ? "chevrons-right" : "chevron"} size={16} />
    </button>
  );
}

export default function Pagination({ total, page, pageSize, onChange, disabled, itemCount }) {
  const last = lastPageIndex(total, pageSize);
  const offset = page * pageSize;
  const start = itemCount === 0 || offset >= total ? 0 : offset + 1;
  const end = start ? Math.min(total, offset + (itemCount ?? pageSize)) : 0;
  return (
    <div className="list-pagination">
      <p className="pagination-range" aria-live="polite">
        전체 {total.toLocaleString("ko-KR")} 개
        {start > 0 && ` 중 ${start.toLocaleString("ko-KR")}–${end.toLocaleString("ko-KR")} 개`}
      </p>
      {last > 0 && (
        <nav aria-label="목록 페이지 이동">
          <PageEdge
            label="첫 페이지"
            reverse
            double
            disabled={disabled || page === 0}
            onClick={() => onChange(0)}
          />
          <PageEdge
            label="이전 페이지"
            reverse
            disabled={disabled || page === 0}
            onClick={() => onChange(page - 1)}
          />
          {pageNumbers(page, last).map((number) =>
            typeof number === "number" ? (
              <button
                key={number}
                type="button"
                aria-label={`${number + 1}페이지`}
                aria-current={number === page ? "page" : undefined}
                onClick={() => onChange(number)}
                disabled={disabled}
              >
                {number + 1}
              </button>
            ) : (
              <span key={number} aria-hidden="true">
                …
              </span>
            ),
          )}
          <PageEdge
            label="다음 페이지"
            disabled={disabled || page >= last}
            onClick={() => onChange(page + 1)}
          />
          <PageEdge
            label="마지막 페이지"
            double
            disabled={disabled || page >= last}
            onClick={() => onChange(last)}
          />
        </nav>
      )}
    </div>
  );
}
