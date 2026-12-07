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
import { navigateTo } from "../../utils/navigation.js";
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
    dbPlatformTemplates,
    platformListError,
    latest,
    getT,
    p,
  } = state;
  if (page === "platform" && view === "list") {
    const visibleTemplates = dbPlatformTemplates.filter((t) => t.status !== "DRAFT");
    const rows = visibleTemplates.filter(
      (t) => (filter === "all" || String(t.industry_id) === filter) && t.platform_name.includes(q),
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
        <Metrics
          items={[
            ["등록 플랫폼", visibleTemplates.length],
            [
              "승인 검토 대기",
              dbPlatformTemplates.filter((template) => template.status === "IN_REVIEW").length,
            ],
            [
              "등록 입점사",
              dbPlatformTemplates.reduce((sum, row) => sum + Number(row.merchant_count || 0), 0),
            ],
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
                {platformListError && (
                  <tr>
                    <td colSpan={6} className="empty">
                      {platformListError}
                    </td>
                  </tr>
                )}
                {!rows.length && !platformListError && (
                  <tr>
                    <td colSpan={6} className="empty">
                      등록된 플랫폼이 없습니다. 플랫폼 등록을 시작해 주세요.
                    </td>
                  </tr>
                )}
                {rows.map((t) => {
                  return (
                    <tr key={t.platform_template_id}>
                      <td>
                        <button
                          className="rowbtn"
                          onClick={() => {
                            const editor = db.platform_template.find(
                              (item) =>
                                item.platform_template_id === t.platform_template_id &&
                                item.db_managed,
                            );
                            if (editor) open(editor, "platform");
                          }}
                        >
                          {t.platform_name}
                        </button>
                      </td>
                      <td>{t.industry_name}</td>
                      <td>{t.industry_version}</td>
                      <td>{t.version}</td>
                      <td>
                        <Chip s={t.status} />
                      </td>
                      <td>{t.merchant_count}개사</td>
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
