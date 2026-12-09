/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 정산 건 선택 목록의 주문 금액과 판매대금을 공통 금액 기준선에 맞춥니다.
 */
/**
 * 담당자: 김다윤
 * 날짜: 2026-12-06
 * 기능: 기존 화면의 API 요청에 공통 서버 주소와 인증 쿠키 전달 설정을 적용합니다.
 */
import { apiFetch } from "@/utils/api.js";
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 문의 화면에서 정산 건을 고르는 부품으로, 주문번호 검색·상태 칩으로 좁힌 목록에서 한 건을 고르고 고른 건을 위에 요약해 보여 줍니다.
 */
import { useEffect, useState } from "react";
import { Chips, won } from "../dashboard/DashboardParts.jsx";
import { SETTLEMENT_STATUS } from "../../utils/settlementSteps.js";

const FILTERS = ["ALL", "PAID", "DUE", "WAITING_USAGE", "HELD"];
const PAGE = 30;

/** 입점자 목록(sellerAmount·orderAmount)과 플랫폼 목록(amount·amountIsOrder)의 금액을 한 모양으로 맞춥니다. */
function amountOf(o) {
  if (o.sellerAmount != null) return { value: o.sellerAmount, order: false };
  if (o.amount != null) return { value: o.amount, order: o.amountIsOrder };
  return { value: o.orderAmount, order: true };
}

/**
 * url: 상태·검색·페이지를 받는 목록 API(입점자 settlements 또는 플랫폼 transactions).
 * value: 고른 건 객체 또는 null. showMerchant: 행에 입점사 이름을 보일지.
 */
export default function SettlementPicker({ url, value, onChange, showMerchant = false }) {
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    // 입력이 멈추고 0.25초 뒤에 검색합니다.
    const timer = setTimeout(() => {
      setLoading(true);
      const query = new URLSearchParams({ status, page: "0", size: String(PAGE) });
      if (q.trim()) query.set("q", q.trim());
      apiFetch(`${url}?${query}`, {})
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
        .then((result) => active && setData(result))
        .catch(() => active && setData({ items: [], counts: [], total: 0 }))
        .finally(() => active && setLoading(false));
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [url, status, q]);

  const counts = Object.fromEntries((data?.counts ?? []).map((c) => [c.status, c.count]));
  const items = data?.items ?? [];
  const chosen = value ? amountOf(value) : null;

  return (
    <div className="inq-field">
      <span className="inq-label">
        정산 건 <small>선택하지 않으면 일반 문의로 접수됩니다</small>
      </span>
      {value ? (
        <div className="inq-selected">
          <div>
            <b>{value.orderId}</b>
            <small>
              {showMerchant && value.merchantName ? `${value.merchantName} · ` : ""}
              {SETTLEMENT_STATUS[value.status][0]} · {won(chosen.value)}
              {chosen.order ? " (주문 금액)" : ""}
            </small>
          </div>
          <button type="button" onClick={() => onChange(null)}>
            선택 해제
          </button>
        </div>
      ) : (
        <div className="inq-selected none">아래 목록에서 문의할 정산 건을 고르세요 (선택)</div>
      )}
      <div className="inq-picker">
        <div className="inq-picker-bar">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={showMerchant ? "주문번호 또는 입점사 검색" : "주문번호 검색"}
          />
          <Chips
            items={FILTERS.map((key) => ({
              key,
              label: key === "ALL" ? "전체" : SETTLEMENT_STATUS[key][0],
              count: counts[key] ?? 0,
            }))}
            value={status}
            onChange={setStatus}
          />
        </div>
        <div className="inq-rows">
          {items.map((o) => {
            const amount = amountOf(o);
            return (
              <button
                key={o.itemId}
                type="button"
                className={`inq-row${value?.itemId === o.itemId ? " on" : ""}`}
                onClick={() => onChange(o)}
              >
                <span>
                  <b>{o.orderId}</b>
                  <small>
                    {showMerchant && o.merchantName ? `${o.merchantName} · ` : ""}
                    {o.usedDate ? `이용 ${o.usedDate.slice(5).replace("-", ".")}` : "이용일 미정"}
                  </small>
                </span>
                <span className={`status status-${SETTLEMENT_STATUS[o.status][1]}`}>
                  {SETTLEMENT_STATUS[o.status][0]}
                </span>
                <span className="amt amount-value">
                  {won(amount.value)}
                  <small>{amount.order ? "주문 금액" : "판매대금"}</small>
                </span>
              </button>
            );
          })}
          {!items.length && (
            <div className="inq-empty">
              {loading ? "불러오는 중…" : "해당하는 정산 건이 없습니다"}
            </div>
          )}
        </div>
      </div>
      {data && data.total > items.length && (
        <small className="dash-muted">
          최근 {items.length} 건만 보입니다. 주문번호로 검색하면 전체{" "}
          {data.total.toLocaleString("ko-KR")}
          건에서 찾습니다.
        </small>
      )}
    </div>
  );
}
