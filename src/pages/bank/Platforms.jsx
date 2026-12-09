/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 플랫폼 목록의 필터 결과는 흰색 배경으로 표시하고 수치 셀을 정렬합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 플랫폼 목록과 선택 상세에서 기존 승인 검토 또는 반려 상태를 강조합니다.
 */
import { templateAttention } from "../../utils/bankAttention.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 필터링한 플랫폼 목록에 페이지 이동과 표시 개수 선택을 제공합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 해시 대신 일반 URL 경로로 화면을 이동하고 기존 로그인·메뉴 동작을 유지합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: 검토 요청된 플랫폼 목록과 등록·정책·계약·계좌 화면을 연결합니다.
 */
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 플랫폼 목록에서 선택한 플랫폼의 요약을 확인하고 기존 상세 관리 화면으로 이동합니다. */
import { useState } from "react";
import Icon from "../../components/ui/Icon.jsx";
import Pagination, { PageSizeSelect } from "../../components/ui/Pagination.jsx";
import useListPagination from "../../hooks/useListPagination.js";
import { navigateTo } from "../../utils/navigation.js";
import { Chip, B, Input, Sel, Head, status } from "../../components/ui/BankControls.jsx";
import PlatformRegistration from "./components/platforms/PlatformRegistration.jsx";

import PlatformDetails from "./components/platforms/PlatformDetails.jsx";

export default function Page(state) {
  const [selectedId, setSelectedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const {
    db,
    page,
    view,
    setView,
    setStep,
    setCandidate,
    setBaseId,
    setPlatformName,
    q,
    setQ,
    filter,
    setFilter,
    writer,
    open,
    dbPlatformTemplates,
    platformListError,
  } = state;
  const visibleTemplates = dbPlatformTemplates.filter((t) => t.status !== "DRAFT");
  const industryOptions = [
    ...new Map(visibleTemplates.map((t) => [String(t.industry_id), t.industry_name])).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], "ko"));
  const rows = visibleTemplates.filter(
    (t) =>
      (filter === "all" || String(t.industry_id) === filter) &&
      (statusFilter === "all" || t.status === statusFilter) &&
      t.platform_name.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()),
  );
  const pagination = useListPagination(
    rows.length,
    JSON.stringify([view, filter, q, statusFilter]),
  );
  const pageRows = rows.slice(pagination.start, pagination.end);
  if (page === "platform" && view === "list") {
    const selected = pageRows.find((row) => row.platform_template_id === selectedId);
    const openDetails = (template) => {
      const editor = db.platform_template.find(
        (item) => item.platform_template_id === template.platform_template_id && item.db_managed,
      );
      if (editor) open(editor, "platform");
    };
    return (
      <>
        <Head
          title="플랫폼 관리"
          desc="플랫폼 정보 연동부터 계약서 검토·승인까지 한 흐름으로 관리합니다."
          action={
            <B
              primary
              disabled={!writer}
              onClick={() => {
                navigateTo("/bank/platform", { replace: true });
                setView("new");
                setCandidate("");
                setBaseId("");
                setPlatformName("");
                setStep(1);
              }}
            >
              ＋ 플랫폼 등록
            </B>
          }
        />
        <section className="platform-catalog">
          <div className="platform-summary" aria-label="플랫폼 현황">
            <div>
              <span>등록 플랫폼</span>
              <strong>
                {visibleTemplates.length}
                <small>개</small>
              </strong>
            </div>
            <div>
              <span>승인 검토 대기</span>
              <strong>
                {dbPlatformTemplates.filter((template) => template.status === "IN_REVIEW").length}
                <small>건</small>
              </strong>
            </div>
            <div>
              <span>등록 입점사</span>
              <strong>
                {dbPlatformTemplates.reduce((sum, row) => sum + Number(row.merchant_count || 0), 0)}
                <small>개사</small>
              </strong>
            </div>
          </div>
          <div className="platform-workspace">
            <nav className="platform-industry-nav" aria-label="소속 업종별 플랫폼">
              <h2>소속 업종</h2>
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                aria-current={filter === "all" ? "true" : undefined}
                onClick={() => setFilter("all")}
              >
                <span>전체 업종</span>
                <strong>{visibleTemplates.length}</strong>
              </button>
              {industryOptions.map(([id, name]) => (
                <button
                  type="button"
                  key={id}
                  className={filter === id ? "active" : ""}
                  aria-current={filter === id ? "true" : undefined}
                  onClick={() => setFilter(id)}
                >
                  <span>{name}</span>
                  <strong>
                    {visibleTemplates.filter((t) => String(t.industry_id) === id).length}
                  </strong>
                </button>
              ))}
            </nav>
            <section className="platform-main">
              <div className="platform-toolbar">
                <div>
                  <h2>플랫폼 목록</h2>
                  <span>총 {rows.length} 건</span>
                </div>
                <label className="merchant-search">
                  <Icon name="search" />
                  <Input
                    value={q}
                    onChange={setQ}
                    placeholder="플랫폼명 검색"
                    aria-label="플랫폼명 검색"
                  />
                </label>
                <Sel
                  className="platform-industry-select"
                  aria-label="업종 필터"
                  value={filter}
                  onChange={setFilter}
                  opts={[["all", "전체 업종"], ...industryOptions]}
                />
                <Sel
                  aria-label="승인 상태 필터"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  opts={[
                    ["all", "전체 상태"],
                    ["IN_REVIEW", status.IN_REVIEW],
                    ["APPROVED", status.APPROVED],
                    ["REJECTED", status.REJECTED],
                  ]}
                />
                <PageSizeSelect
                  value={pagination.pageSize}
                  onChange={(size) => {
                    setSelectedId(null);
                    pagination.setPageSize(size);
                  }}
                />
              </div>
              <div
                className={
                  selected
                    ? "platform-catalog-grid"
                    : "platform-catalog-grid platform-catalog-grid--full"
                }
              >
                <div
                  className="platform-table-list"
                  data-filtered={filter !== "all" || statusFilter !== "all" || Boolean(q.trim())}
                >
                  <div className="scroll">
                    <table>
                      <thead>
                        <tr>
                          {["플랫폼", "업종", "입점사", "승인 상태", ""].map((h) => (
                            <th key={h}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {platformListError && (
                          <tr>
                            <td colSpan={5} className="empty">
                              {platformListError}
                            </td>
                          </tr>
                        )}
                        {!rows.length && !platformListError && (
                          <tr>
                            <td colSpan={5} className="empty">
                              등록된 플랫폼이 없습니다. 플랫폼 등록을 시작해 주세요.
                            </td>
                          </tr>
                        )}
                        {pageRows.map((t) => {
                          return (
                            <tr
                              key={t.platform_template_id}
                              data-work-attention={
                                filter === "all" && statusFilter === "all" && !q.trim()
                                  ? templateAttention(t.status)
                                  : undefined
                              }
                              onClick={() => setSelectedId(t.platform_template_id)}
                              className={
                                selected?.platform_template_id === t.platform_template_id
                                  ? "platform-selected"
                                  : ""
                              }
                            >
                              <td className="platform-name-cell">
                                <button
                                  className="rowbtn"
                                  onClick={() => setSelectedId(t.platform_template_id)}
                                >
                                  {t.platform_name}
                                </button>
                                <small>{t.version}</small>
                              </td>
                              <td>{t.industry_name}</td>
                              <td data-quantity="true">{t.merchant_count} 개사</td>
                              <td>
                                <Chip s={t.status} />
                              </td>
                              <td className="platform-row-arrow" aria-hidden="true">
                                ›
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    total={rows.length}
                    page={pagination.page}
                    pageSize={pagination.pageSize}
                    onChange={(next) => {
                      if (next !== pagination.page) setSelectedId(null);
                      pagination.setPage(next);
                    }}
                  />
                </div>
                {selected && (
                  <aside
                    className="platform-preview"
                    data-work-attention={templateAttention(selected.status)}
                    aria-label="선택한 플랫폼 상세"
                  >
                    <div className="platform-preview-head">
                      <span>플랫폼 상세 정보</span>
                      <button
                        type="button"
                        aria-label="상세 패널 닫기"
                        onClick={() => setSelectedId(null)}
                      >
                        ×
                      </button>
                    </div>
                    <div className="platform-preview-title">
                      <div>
                        <h3>{selected.platform_name}</h3>
                        <p>{selected.industry_name || "업종 미확인"}</p>
                      </div>
                      <Chip s={selected.status} />
                    </div>
                    <h4>템플릿 및 운영 정보</h4>
                    <dl>
                      <div>
                        <dt>적용 원본 템플릿</dt>
                        <dd>{selected.industry_version || "—"}</dd>
                      </div>
                      <div>
                        <dt>플랫폼 버전</dt>
                        <dd>{selected.version || "—"}</dd>
                      </div>
                      <div>
                        <dt>등록 입점사</dt>
                        <dd>{selected.merchant_count} 개사</dd>
                      </div>
                    </dl>
                    <B onClick={() => openDetails(selected)}>플랫폼 상세 관리</B>
                  </aside>
                )}
              </div>
            </section>
          </div>
        </section>
      </>
    );
  }
  if (page === "platform" && view === "new") {
    return <PlatformRegistration {...state} />;
  }
  if (page === "platform" && view === "edit") {
    return <PlatformDetails {...state} />;
  }
  return null;
}
