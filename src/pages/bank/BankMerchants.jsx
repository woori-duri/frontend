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
import { useEffect, useMemo, useState } from "react";
import { Chip, Input, Sel, Head, Panel, Metrics } from "../../components/ui/BankControls.jsx";

export default function Page({ page, q, setQ, filter, setFilter }) {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
    return [...byId.entries()].map(([id, name]) => [id, name]);
  }, [merchants]);
  const rows = merchants.filter(
    (merchant) =>
      (filter === "all" || String(merchant.platform_id) === filter) &&
      `${merchant.merchant_name} ${merchant.merchant_code} ${merchant.external_merchant_id}`
        .toLocaleLowerCase()
        .includes(q.trim().toLocaleLowerCase()),
  );

  if (page !== "merchant") return null;
  return (
    <>
      <Head title="입점사 관리" desc="승인된 플랫폼 템플릿에 등록된 입점사와 계좌를 조회합니다." />
      <Metrics
        items={[
          ["승인 플랫폼 입점사", merchants.length],
          ["계좌 확인 완료", merchants.filter((merchant) => merchant.account_is_verified).length],
          ["조회 결과", rows.length],
        ]}
      />
      <Panel>
        {loading ? (
          <p role="status">입점사 정보를 불러오는 중입니다.</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <>
            <div className="filters">
              <Sel
                value={filter}
                onChange={setFilter}
                opts={[["all", "전체 플랫폼"], ...platforms]}
              />
              <Input value={q} onChange={setQ} placeholder="입점사명·코드 검색" />
            </div>
            <table>
              <thead>
                <tr>
                  {[
                    "입점사명",
                    "소속 플랫폼",
                    "입점사 코드",
                    "외부 ID",
                    "정산 계좌",
                    "계좌 확인",
                    "상태",
                  ].map((heading) => (
                    <th key={heading}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((merchant) => (
                  <tr key={merchant.merchant_id}>
                    <td>{merchant.merchant_name}</td>
                    <td>{merchant.platform_name}</td>
                    <td>{merchant.merchant_code}</td>
                    <td>{merchant.external_merchant_id}</td>
                    <td>{merchant.settlement_account_id ? "등록됨" : "미등록"}</td>
                    <td>
                      <Chip s={merchant.account_is_verified ? "확인 완료" : "미확인"} />
                    </td>
                    <td>
                      <Chip s={merchant.status} />
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan="7">
                      {merchants.length ? "검색 결과가 없습니다." : "등록된 입점사가 없습니다."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </>
        )}
      </Panel>
    </>
  );
}
