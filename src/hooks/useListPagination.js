/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 전체 데이터를 받은 목록에서 검색 조건과 데이터 개수에 맞춰 페이지를 유지합니다.
 */
import { useState } from "react";
import { DEFAULT_PAGE_SIZE, lastPageIndex } from "../utils/pagination.js";

export default function useListPagination(total, scope) {
  const [pageSize, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [position, setPosition] = useState({ scope, page: 0 });
  const page =
    position.scope === scope ? Math.min(position.page, lastPageIndex(total, pageSize)) : 0;
  if (position.scope !== scope || position.page !== page) {
    setPosition({ scope, page });
  }

  return {
    page,
    pageSize,
    start: page * pageSize,
    end: (page + 1) * pageSize,
    setPage: (nextPage) => setPosition({ scope, page: nextPage }),
    setPageSize: (size) => {
      setSize(size);
      setPosition({ scope, page: 0 });
    },
  };
}
