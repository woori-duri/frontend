/**
 * 담당자: 김다윤
 * 날짜: 2026-11-26
 * 기능: 목업 기반 플랫폼 목록과 버전 우선 등록·정책·계약·계좌 화면을 연결합니다.
 */
import * as d from "../../utils/safeReactData.js";
import {
  Chip,
  B,
  Input,
  Sel,
  Head,
  Panel,
  Metrics,
  status,
} from "../../components/ui/BankControls.jsx";
const { ind } = d;
import PlatformRegistration from "./components/platforms/PlatformRegistration.jsx";

import PlatformDetails from "./components/platforms/PlatformDetails.jsx";

export default function Page(state) {
  const {
    db,
    page,
    view,
    setView,
    edit,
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
    platforms,
    latest,
    getT,
    p,
  } = state;
  if (page === "platform" && view === "list") {
    const rows = platforms.filter(
      (p) => (filter === "all" || String(p.industry_id) === filter) && p.platform_name.includes(q),
    );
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
                sessionStorage.removeItem("woori-bank-console-draft");
                window.history.replaceState(null, "", "#platform");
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
        <Metrics
          items={[
            ["등록 플랫폼", platforms.length],
            [
              "승인 검토 대기",
              platforms.filter((platform) => latest(platform.platform_id)?.status === "IN_REVIEW")
                .length,
            ],
            ["등록 입점사", db.merchant.length],
          ]}
        />
        <Panel>
          <div className="between">
            <h2>플랫폼 목록</h2>
            <span className="count">총 {rows.length}건</span>
          </div>
          <div className="filters">
            <Input value={q} onChange={setQ} placeholder="플랫폼명 검색" />
            <Sel
              value={filter}
              onChange={setFilter}
              opts={[
                ["all", "전체 업종"],
                ...d.industries.map((i) => [String(i.industry_id), i.industry_name]),
              ]}
            />
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {["플랫폼명", "업종", "상속 원본", "플랫폼 버전", "승인 상태", "입점사"].map(
                    (h) => (
                      <th key={h}>{h}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {!rows.length && (
                  <tr>
                    <td colSpan={6} className="empty">
                      등록된 플랫폼이 없습니다. 플랫폼 등록을 시작해 주세요.
                    </td>
                  </tr>
                )}
                {rows.map((p) => {
                  let t = latest(p.platform_id);
                  let base = getT(t.industry_template_id);
                  return (
                    <tr key={p.platform_id}>
                      <td>
                        <button className="rowbtn" onClick={() => open(t, "platform")}>
                          {p.platform_name}
                        </button>
                      </td>
                      <td>{ind(p.industry_id).industry_name}</td>
                      <td>{base?.version || t.industry_version || "—"}</td>
                      <td>{t.version}</td>
                      <td>
                        <Chip s={t.status} />
                      </td>
                      <td>
                        {db.merchant.filter((m) => m.platform_id === p.platform_id).length}개사
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="note neutral spaced">
            의약품·항공 시연 승인본이 준비되어 있습니다. 숙박은 업종 템플릿에서 승인 후 ‘플랫폼에서
            확인’을 눌러 이어갈 수 있습니다.
          </div>
        </Panel>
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
