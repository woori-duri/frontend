/**
 * 담당자: 김수아
 * 날짜: 2026-12-02
 * 기능: 은행이 전체 플랫폼의 입점사와 정산 계좌를 검색하고 조회합니다.
 */
import * as d from "../../utils/safeReactData.js";
import {
  Chip,
  Input,
  Sel,
  Head,
  Panel,
  Metrics,
  status,
} from "../../components/ui/BankControls.jsx";
export default function Page(state) {
  const { db, page, q, setQ, filter, setFilter, platforms, getP, p } = state;
  if (page === "merchant") {
    const registeredPlatforms = platforms.filter((platform) => platform.status === "ACTIVE");
    const rows = db.merchant.filter(
      (m) =>
        (filter === "all" || String(m.platform_id) === filter) &&
        `${m.merchant_name} ${m.merchant_code} ${m.external_merchant_id}`.includes(q),
    );
    return (
      <>
        <Head title="입점사 관리" desc="플랫폼에서 연동된 입점사 정보와 계좌를 조회합니다." />
        <Metrics
          items={[
            ["전체 입점사", db.merchant.length],
            [
              "계좌 확인 완료",
              db.merchant.filter(
                (m) =>
                  db.settlement_account.find((a) => a.account_id === m.settlement_account_id)
                    ?.is_verified,
              ).length,
            ],
            ["조회 결과", rows.length],
          ]}
        />
        <Panel>
          <div className="filters">
            <Sel
              value={filter}
              onChange={setFilter}
              opts={[
                ["all", "전체 플랫폼"],
                ...registeredPlatforms.map((platform) => [
                  String(platform.platform_id),
                  platform.platform_name,
                ]),
              ]}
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
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                let a = db.settlement_account.find((a) => a.account_id === m.settlement_account_id);
                return (
                  <tr key={m.merchant_id}>
                    <td>{m.merchant_name}</td>
                    <td>{getP(m.platform_id).platform_name}</td>
                    <td>{m.merchant_code}</td>
                    <td>{m.external_merchant_id}</td>
                    <td>{a?.account_number}</td>
                    <td>
                      <Chip s={a?.is_verified ? "확인 완료" : "미확인"} />
                    </td>
                    <td>
                      <Chip s={m.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </>
    );
  }
  return null;
}
