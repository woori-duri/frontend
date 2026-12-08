/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 목록의 마지막 페이지와 페이지 번호 표시 범위를 계산합니다.
 */
export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZES = [10, 20, 50];

export const lastPageIndex = (total, pageSize) => Math.max(0, Math.ceil(total / pageSize) - 1);

export function pageNumbers(page, last) {
  if (last < 7) return Array.from({ length: last + 1 }, (_, index) => index);
  const start = Math.max(1, Math.min(page - 1, last - 4));
  const end = Math.min(last - 1, Math.max(page + 1, 4));
  const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  return [
    0,
    ...(start > 1 ? ["before"] : []),
    ...middle,
    ...(end < last - 1 ? ["after"] : []),
    last,
  ];
}
