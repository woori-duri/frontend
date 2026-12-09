/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 입점사 요약에서 미확인 계좌가 있을 때 건수만 강조합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 입점사 검색과 플랫폼·계좌 필터 결과를 페이지별로 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 승인 플랫폼의 입점사를 업종별로 탐색하고 기존 검색 및 계좌 필터로 조회합니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: 승인된 플랫폼 템플릿에 연결된 입점사만 조회해 검색·필터링합니다.
 */
import { useEffect, useId, useMemo, useState } from "react";
import Icon from "../../components/ui/Icon.jsx";
import Pagination, { PageSizeSelect } from "../../components/ui/Pagination.jsx";
import useListPagination from "../../hooks/useListPagination.js";
/** 담당자: 최윤하 / 날짜: 2026-12-07 / 기능: 입점사를 소속 플랫폼과 계좌 확인 상태로 탐색합니다. */
import { Chip, Input, Sel, Head } from "../../components/ui/BankControls.jsx";

export default function Page({ page, q, setQ, filter, setFilter }) {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [platformIndustries, setPlatformIndustries] = useState(new Map());
  const [industryExpansion, setIndustryExpansion] = useState({});
  const industryListId = useId();

  useEffect(() => {
    const controller = new AbortController();
    async function loadMerchants() {
      try {
        const [merchantResponse, templateResponse] = await Promise.all([
          apiFetch("/api/v1/platform-registration/bank-platforms/merchants/all", {
            signal: controller.signal,
          }),
          apiFetch("/api/v1/platform-registration/templates", {
            signal: controller.signal,
          }),
        ]);
        if (!merchantResponse.ok || !templateResponse.ok) {
          throw new Error("승인된 플랫폼 입점사 조회에 실패했습니다.");
        }
        const [merchantRows, templateRows] = await Promise.all([
          merchantResponse.json(),
          templateResponse.json(),
        ]);
        const approvedPlatformIds = new Set(
          (Array.isArray(templateRows) ? templateRows : [])
            .filter((template) => template.status === "APPROVED")
            .map((template) => String(template.platform_id)),
        );
        setPlatformIndustries(
          new Map(
            (Array.isArray(templateRows) ? templateRows : [])
              .filter((template) => template.status === "APPROVED")
              .map((template) => [
                String(template.platform_id),
                template.industry_name || "업종 미확인",
              ]),
          ),
        );
        setMerchants(
          (Array.isArray(merchantRows) ? merchantRows : []).filter((merchant) =>
            approvedPlatformIds.has(String(merchant.platform_id)),
          ),
        );
      } catch (cause) {
        if (cause.name !== "AbortError") setError(cause.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadMerchants();
    return () => controller.abort();
  }, []);

  const platforms = useMemo(() => {
    const byId = new Map();
    merchants.forEach((merchant) => byId.set(String(merchant.platform_id), merchant.platform_name));
    return [...byId.entries()]
      .map(([id, name]) => [
        id,
        name,
        merchants.filter((merchant) => String(merchant.platform_id) === id).length,
        platformIndustries.get(id) || "업종 미확인",
      ])
      .sort((a, b) => a[3].localeCompare(b[3], "ko") || a[1].localeCompare(b[1], "ko"));
  }, [merchants, platformIndustries]);
  const platformGroups = [...new Set(platforms.map((platform) => platform[3]))];
  const unverifiedCount = merchants.filter((merchant) => !merchant.account_is_verified).length;
  const rows = merchants.filter(
    (merchant) =>
      (filter === "all" || String(merchant.platform_id) === filter) &&
      (accountFilter === "all" ||
        Boolean(merchant.account_is_verified) === (accountFilter === "verified")) &&
      `${merchant.merchant_name} ${merchant.merchant_code} ${merchant.external_merchant_id}`
        .toLocaleLowerCase()
        .includes(q.trim().toLocaleLowerCase()),
  );

  const pagination = useListPagination(rows.length, JSON.stringify([filter, accountFilter, q]));
  if (page !== "merchant") return null;
  return (
    <>
      <Head title="입점사 관리" desc="승인된 플랫폼 템플릿에 등록된 입점사와 계좌를 조회합니다." />
      <section className="bank-merchant-catalog">
        <div className="merchant-overview" aria-label="입점사 현황">
          <div>
            <span>전체 입점사</span>
            <strong>
              {merchants.length}
              <small>개사</small>
            </strong>
          </div>
          <div>
            <span>계좌 확인 완료</span>
            <strong>
              {merchants.filter((merchant) => merchant.account_is_verified).length}
              <small>개사</small>
            </strong>
          </div>
          <div>
            <span>계좌 확인 필요</span>
            <strong className={unverifiedCount > 0 ? "merchant-warning-count" : undefined}>
              {unverifiedCount}
              <small>개사</small>
            </strong>
          </div>
        </div>
        {loading ? (
          <p role="status">입점사 정보를 불러오는 중입니다.</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <div className="bank-merchant-workspace">
            <nav className="merchant-platform-nav" aria-label="소속 플랫폼별 입점사">
              <h2>소속 플랫폼</h2>
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                onClick={() => setFilter("all")}
                aria-current={filter === "all" ? "true" : undefined}
              >
                <span>전체 플랫폼</span>
                <strong>{merchants.length}</strong>
              </button>
              {platformGroups.map((industry) => {
                const group = platforms.filter((platform) => platform[3] === industry);
                const containsSelection = group.some(([id]) => id === filter);
                const expanded = Object.hasOwn(industryExpansion, industry)
                  ? industryExpansion[industry]
                  : containsSelection;
                const groupId = `${industryListId}-${encodeURIComponent(industry)}`;
                return (
                  <div className="merchant-industry-group" key={industry}>
                    <h3>
                      <button
                        type="button"
                        className={containsSelection && !expanded ? "contains-selection" : ""}
                        aria-expanded={expanded}
                        aria-controls={groupId}
                        onClick={() =>
                          setIndustryExpansion((current) => ({ ...current, [industry]: !expanded }))
                        }
                      >
                        <Icon name={expanded ? "chevron-down" : "chevron"} size={16} />
                        <span>{industry}</span>
                        <strong>{group.reduce((total, [, , count]) => total + count, 0)}</strong>
                      </button>
                    </h3>
                    <ul id={groupId} className="merchant-platform-list" hidden={!expanded}>
                      {group.map(([id, name, count]) => (
                        <li key={id}>
                          <button
                            type="button"
                            className={filter === id ? "active" : ""}
                            onClick={() => setFilter(id)}
                            aria-current={filter === id ? "true" : undefined}
                          >
                            <span>{name}</span>
                            <strong>{count}</strong>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </nav>
            <section className="merchant-table-area" aria-labelledby="merchant-table-title">
              <div className="merchant-table-heading">
                <div>
                  <h2 id="merchant-table-title">입점사 목록</h2>
                  <p>
                    {filter === "all"
                      ? "전체 플랫폼"
                      : platforms.find(([id]) => id === filter)?.[1] || "선택한 플랫폼"}{" "}
                    · {rows.length} 개사
                  </p>
                </div>
              </div>
              <div className="merchant-filters">
                <Sel
                  className="merchant-platform-select"
                  aria-label="소속 플랫폼 필터"
                  value={filter}
                  onChange={setFilter}
                  opts={[["all", "전체 플랫폼"], ...platforms.map(([id, name]) => [id, name])]}
                />
                <Sel
                  aria-label="계좌 확인 상태 필터"
                  value={accountFilter}
                  onChange={setAccountFilter}
                  opts={[
                    ["all", "전체 계좌 상태"],
                    ["verified", "계좌 확인 완료"],
                    ["unverified", "계좌 확인 필요"],
                  ]}
                />
                <label className="merchant-search">
                  <Icon name="search" />
                  <Input
                    value={q}
                    onChange={setQ}
                    placeholder="입점사명·코드 검색"
                    aria-label="입점사명 또는 코드 검색"
                  />
                </label>
                <PageSizeSelect value={pagination.pageSize} onChange={pagination.setPageSize} />
              </div>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {["입점사명", "소속 플랫폼", "정산 계좌", "계좌 확인", "상태"].map(
                        (heading) => (
                          <th key={heading}>{heading}</th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(pagination.start, pagination.end).map((merchant) => (
                      <tr
                        key={merchant.merchant_id}
                        data-work-attention={
                          !merchant.account_is_verified || merchant.status === "SUSPENDED"
                            ? "warning"
                            : undefined
                        }
                      >
                        <td>
                          <strong>{merchant.merchant_name}</strong>
                          <small className="merchant-code">
                            {merchant.merchant_code} · {merchant.external_merchant_id}
                          </small>
                        </td>
                        <td>{merchant.platform_name}</td>
                        <td>{merchant.settlement_account_id ? "등록됨" : "미등록"}</td>
                        <td>
                          <Chip
                            s={merchant.account_is_verified ? "확인 완료" : "미확인"}
                            tone={merchant.account_is_verified ? "success" : "warning"}
                          />
                        </td>
                        <td>
                          <Chip s={merchant.status} />
                        </td>
                      </tr>
                    ))}
                    {!rows.length && (
                      <tr>
                        <td colSpan="5">
                          {merchants.length ? "검색 결과가 없습니다." : "등록된 입점사가 없습니다."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                total={rows.length}
                page={pagination.page}
                pageSize={pagination.pageSize}
                onChange={pagination.setPage}
              />
            </section>
          </div>
        )}
      </section>
    </>
  );
}
