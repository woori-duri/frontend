/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본 플랫폼 연동·상속·지급보류·계약 대조·계좌 확인을 제공합니다.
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
    q,
    setQ,
    filter,
    setFilter,
    writer,
    open,
    platforms,
    latest,
    p,
  } = state;
  if (page === "platform" && view === "list") {
    const rows = platforms.filter(
      (p) =>
        (filter === "all" || String(p.industry_id) === filter) &&
        `${p.platform_name} ${p.platform_code}`.includes(q),
    );
    return (
      <>
        <Head
          title="플랫폼 관리"
          desc="제휴 플랫폼 데이터 연동 및 승인 정산 정책을 관리합니다."
          action={
            <B
              primary
              disabled={!writer}
              onClick={() => {
                setView("new");
                setCandidate("");
                setBaseId("");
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
            ["적용 업종", new Set(platforms.map((p) => p.industry_id)).size],
            ["등록 입점사", db.merchant.length],
          ]}
        />
        <Panel>
          <h2>플랫폼 목록</h2>
          <div className="filters">
            <Input value={q} onChange={setQ} placeholder="플랫폼명·연동 코드 검색" />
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
                  {["플랫폼명", "업종", "템플릿 버전", "플랫폼 상태", "승인 상태", "입점사"].map(
                    (h) => (
                      <th key={h}>{h}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  let t = latest(p.platform_id);
                  return (
                    <tr key={p.platform_id}>
                      <td>
                        <button className="rowbtn" onClick={() => open(t, "platform")}>
                          {p.platform_name}
                        </button>
                        <span className="code">{p.platform_code}</span>
                      </td>
                      <td>{ind(p.industry_id).industry_name}</td>
                      <td>{t.version}</td>
                      <td>
                        <Chip s={p.status} />
                      </td>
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
