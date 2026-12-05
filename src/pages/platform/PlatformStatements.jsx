/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 플랫폼 운영자의 정산 명세 화면에서 업무일별 지급 명세(매출·PG 수수료·플랫폼 수수료·입점사 판매대금), 입점사별 내역, 주문별 명세서를 실데이터로 보여 줍니다.
 */
import { useEffect, useState } from "react";
import useLiveData from "../../hooks/useLiveData.js";
import {
  Card,
  Empty,
  LiveBadge,
  LoadState,
  day,
  won,
} from "../../components/dashboard/DashboardParts.jsx";

const POLL = 10000;
const PAGE = 20;
const fullDate = (date) => (date ? date.replaceAll("-", ".") : "-");

export default function PlatformStatements() {
  const { data, error, loading, refreshedAt } = useLiveData(
    "/api/analytics/platform/statements",
    POLL,
  );
  const [selected, setSelected] = useState(null);
  const [showItems, setShowItems] = useState(false);
  useEffect(() => setShowItems(false), [selected]);
  if (!data) return <LoadState loading={loading} error={error} data={data} />;
  const s = data.statements.find((x) => x.date === selected) ?? data.statements[0];

  if (!s) {
    return (
      <div className="dash">
        <Card title="정산 명세">
          <Empty tone="gray" title="아직 지급된 정산이 없습니다">
            은행이 입점사에 지급을 마친 업무일마다 명세가 만들어집니다.
          </Empty>
        </Card>
      </div>
    );
  }

  return (
    <div className="dash">
      <div className="dash-row r-1-3">
        <Card
          title="명세 목록"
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
                  <small>
                    {x.count.toLocaleString("ko-KR")}건 · 입점사 {x.merchants.length}곳
                  </small>
                </div>
                <div className="right">
                  <b>{won(x.sellerAmount)}</b>
                  <small>판매대금</small>
                </div>
              </button>
            ))}
          </div>
          <div className="dash-foot">지급이 없던 날(주말 등)은 명세가 없습니다.</div>
        </Card>

        <Card
          title={`${fullDate(s.date)} 정산 명세`}
          sub={data.platformName}
          action={
            <button type="button" className="dash-btn" onClick={() => setShowItems((v) => !v)}>
              {showItems ? "명세서 닫기" : "명세서 보기"}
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
              <b>{s.count.toLocaleString("ko-KR")}건</b>
            </div>
            <span className="status status-green">지급 완료</span>
          </div>
          <dl className="stmt-lines">
            <dt>총 주문 매출</dt>
            <dd>{won(s.baseAmount)}</dd>
            <dt>판매자 할인 부담</dt>
            <dd>{Number(s.discountAmount) ? `− ${won(s.discountAmount)}` : won(0)}</dd>
            <dt>PG 수수료</dt>
            <dd>{Number(s.pgFeeAmount) ? `− ${won(s.pgFeeAmount)}` : won(0)}</dd>
            <dt>플랫폼 수수료</dt>
            <dd>− {won(s.platformFeeAmount)}</dd>
            <dt className="total">입점사 판매대금</dt>
            <dd className="total">{won(s.sellerAmount)}</dd>
          </dl>
          <div className="dash-hint blue">
            <b>계산 기준</b> 원화 정수로 계산하고, 플랫폼 수수료({won(s.platformPayoutAmount)})는
            플랫폼 계좌로, 판매대금은 각 입점사 계좌로 따로 지급했습니다.
          </div>

          <h4 className="stmt-sub">입점사별 내역</h4>
          <table className="dash-table">
            <thead>
              <tr>
                <th>입점사</th>
                <th className="num">건수</th>
                <th className="num">주문 매출</th>
                <th className="num">플랫폼 수수료</th>
                <th className="num">판매대금</th>
              </tr>
            </thead>
            <tbody>
              {s.merchants.map((m) => (
                <tr key={m.merchantId}>
                  <td>
                    <b>{m.name}</b>
                  </td>
                  <td className="num">{m.count.toLocaleString("ko-KR")}건</td>
                  <td className="num">{won(m.baseAmount)}</td>
                  <td className="num">− {won(m.platformFeeAmount)}</td>
                  <td className="num">
                    <b>{won(m.sellerAmount)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      {showItems && <StatementItems date={s.date} total={s.count} />}
    </div>
  );
}

/** 명세서: 그 지급일에 들어간 주문별 정산 금액. 20건씩 더 불러옵니다. */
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
    fetch(`/api/analytics/platform/statements/${date}/items?page=${page}&size=${PAGE}`, {
      credentials: "same-origin",
    })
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
      title={`${fullDate(date)} 명세서`}
      sub={`주문별 정산 금액 · 전체 ${total.toLocaleString("ko-KR")}건`}
      className="stmt-items"
    >
      {error && <div className="dash-hint">{error}</div>}
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>주문</th>
              <th>입점사</th>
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
                <td>{r.merchantName}</td>
                <td>{fullDate(r.usedDate)}</td>
                <td className="num">{won(r.baseAmount)}</td>
                <td className="num">− {won(r.platformFeeAmount)}</td>
                <td className="num">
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
