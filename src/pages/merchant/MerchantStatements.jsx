/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 입점사 명세 목록의 판매대금을 오른쪽에 고정폭 숫자로 표시합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 오류 표시에서 기존 데이터 조회를 다시 실행하도록 연결합니다.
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
 * 기능: 입점자의 정산 명세서 화면에서 받은 금액 요약(누적·월·마지막 입금), 지급일별 명세(매출·할인·PG 수수료·플랫폼 수수료·판매대금)와 주문별 명세서를 실데이터로 보여 줍니다.
 */
import { useEffect, useState } from "react";
import useLiveData from "../../hooks/useLiveData.js";
import {
  Card,
  Empty,
  LiveBadge,
  LoadState,
  Stat,
  day,
  won,
} from "../../components/dashboard/DashboardParts.jsx";

const POLL = 10000;
const PAGE = 20;
const fullDate = (date) => (date ? date.replaceAll("-", ".") : "-");
const minus = (value) => (Number(value) ? `− ${won(value)}` : won(0));

export default function MerchantStatements() {
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    "/api/analytics/merchant/statements",
    POLL,
  );
  const [selected, setSelected] = useState(null);
  const [showItems, setShowItems] = useState(false);
  useEffect(() => setShowItems(false), [selected]);
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;
  const s = data.statements.find((x) => x.date === selected) ?? data.statements[0];

  if (!s) {
    return (
      <div className="dash">
        <Card title="정산 명세서">
          <Empty tone="gray" title="아직 받은 정산이 없습니다">
            은행이 내 계좌로 판매대금을 보낸 날마다 명세서가 만들어집니다.
          </Empty>
        </Card>
      </div>
    );
  }

  // 받은 금액 요약: 최근 명세가 속한 달 기준으로 월 합계를 냅니다.
  const total = (list) => list.reduce((sum, x) => sum + Number(x.sellerAmount ?? 0), 0);
  const latest = data.statements[0];
  const month = latest.date.slice(0, 7);
  const monthLabel = `${Number(month.slice(5, 7))}월`;

  return (
    <div className="dash">
      <div className="dash-stats three">
        <Stat
          label="받은 판매대금 (누적)"
          value={won(total(data.statements))}
          tone="green"
          icon="check"
          note={`명세서 ${data.statements.length}장`}
        />
        <Stat
          label={`${monthLabel} 받은 금액`}
          value={won(total(data.statements.filter((x) => x.date.startsWith(month))))}
          tone="blue"
          icon="chart"
          note={`${monthLabel} 지급분 합계`}
        />
        <Stat
          label="마지막 입금"
          value={won(latest.sellerAmount)}
          tone="blue"
          icon="calendar"
          note={`${day(latest.date)} 지급`}
        />
      </div>
      <div className="dash-row r-1-3">
        <Card
          title="명세서 목록"
          sub="지급일 순"
          action={<LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />}
        >
          <div className="dash-list">
            {data.statements.map((x) => (
              <button
                key={x.date}
                type="button"
                className={`dash-li dash-li-btn${x.date === s.date ? " on" : ""}`}
                onClick={() => setSelected(x.date)}
              >
                <div>
                  <b>{day(x.date)} 지급</b>
                  <small>{x.count.toLocaleString("ko-KR")} 건</small>
                </div>
                <div className="right amount-value">
                  <b>{won(x.sellerAmount)}</b>
                  <small>판매대금</small>
                </div>
              </button>
            ))}
          </div>
          <div className="dash-foot">지급이 없던 날(주말 등)은 명세서가 없습니다.</div>
        </Card>

        <Card
          title={`${fullDate(s.date)} 정산 명세서`}
          sub={`${data.merchantName} · ${data.platformName}`}
          action={
            <button type="button" className="dash-btn" onClick={() => setShowItems((v) => !v)}>
              {showItems ? "주문별 닫기" : "주문별 보기"}
            </button>
          }
        >
          <div className="stmt-meta">
            <div>
              <small>지급일</small>
              <b>{day(s.date)}</b>
            </div>
            <div>
              <small>포함된 건의 서비스 이용 완료일</small>
              <b>
                {fullDate(s.serviceFrom)} ~ {fullDate(s.serviceTo)}
              </b>
            </div>
            <div>
              <small>건수</small>
              <b>{s.count.toLocaleString("ko-KR")} 건</b>
            </div>
            <span className="status status-green">입금 완료</span>
          </div>
          <dl className="stmt-lines">
            <dt>총 주문 매출</dt>
            <dd>{won(s.baseAmount)}</dd>
            <dt>판매자 할인 부담</dt>
            <dd>{minus(s.discountAmount)}</dd>
            <dt>PG 수수료</dt>
            <dd>{minus(s.pgFeeAmount)}</dd>
            <dt>플랫폼 수수료</dt>
            <dd>{minus(s.platformFeeAmount)}</dd>
            <dt className="total">판매대금 (내 계좌 입금액)</dt>
            <dd className="total">{won(s.sellerAmount)}</dd>
          </dl>
          <div className="dash-hint blue">
            <b>계산 기준</b> 원화 정수로 계산합니다. 플랫폼 수수료는 계약 수수료율로 계산되어
            플랫폼에 따로 지급되고, 판매대금은 등록된 지급 계좌로 입금되었습니다.
          </div>
        </Card>
      </div>
      {showItems && <StatementItems date={s.date} total={s.count} />}
    </div>
  );
}

/** 주문별 명세: 그 지급일에 들어간 내 주문별 정산 금액. 20 건씩 더 불러옵니다. */
function StatementItems({ date, total }) {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRows([]);
    setPage(0);
  }, [date]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch(`/api/analytics/merchant/statements/${date}/items?page=${page}&size=${PAGE}`, {})
      .then((r) =>
        r.ok ? r.json() : Promise.reject(new Error(`명세서를 불러오지 못했습니다 (${r.status})`)),
      )
      .then(
        (result) =>
          active && setRows((prev) => (page === 0 ? result.items : [...prev, ...result.items])),
      )
      .catch((cause) => active && setError(cause.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [date, page]);

  return (
    <Card
      title={`${fullDate(date)} 주문별 명세`}
      sub={`전체 ${total.toLocaleString("ko-KR")} 건`}
      className="stmt-items"
    >
      {error && <div className="dash-hint">{error}</div>}
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>주문</th>
              <th>서비스 이용 완료</th>
              <th className="num">주문 매출</th>
              <th className="num">플랫폼 수수료</th>
              <th className="num">판매대금</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.itemId}>
                <td>
                  <b className="blue">{r.orderId}</b>
                </td>
                <td>{fullDate(r.usedDate)}</td>
                <td className="num" data-quantity="true">
                  {won(r.baseAmount)}
                </td>
                <td className="num" data-quantity="true">
                  − {won(r.platformFeeAmount)}
                </td>
                <td className="num" data-quantity="true">
                  <b>{won(r.sellerAmount)}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="dash-more">
        {rows.length < total ? (
          <button
            type="button"
            className="dash-btn"
            disabled={loading}
            onClick={() => setPage((p) => p + 1)}
          >
            {loading
              ? "불러오는 중"
              : `더 보기 (${rows.length.toLocaleString("ko-KR")} / ${total.toLocaleString("ko-KR")})`}
          </button>
        ) : (
          <span className="dash-muted">{loading ? "불러오는 중" : "모두 표시했습니다"}</span>
        )}
      </div>
    </Card>
  );
}
