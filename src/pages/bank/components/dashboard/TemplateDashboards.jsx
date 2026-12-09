/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 심사 알림과 카드에서 업종·플랫폼을 개행하고 심사 막대의 중복 설명을 제거합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 등록 및 심사 대시보드의 반려와 검토 대기 행을 강조합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 등록 담당 대시보드에서 등록 중인 전체 플랫폼을 페이지별로 표시합니다.
 */
import Pagination, { PageSizeSelect } from "../../../../components/ui/Pagination.jsx";
import useListPagination from "../../../../hooks/useListPagination.js";
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 오류 표시에서 기존 데이터 조회를 다시 실행하도록 연결합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 등록 담당·승인 담당 대시보드에서 도입 신청(등록 담당), 템플릿 진행 단계, 업종별 현황, 보완할 건·심사할 건, 최근 처리, 등록 중 플랫폼을 실시간으로 보여 줍니다.
 */
import useLiveData from "../../../../hooks/useLiveData.js";
import OnboardingRequestsCard from "./OnboardingRequestsCard.jsx";
import {
  Card,
  DashHead,
  DIcon,
  Empty,
  LinkText,
  LiveBadge,
  LoadState,
  Notice,
  Stat,
  count,
  kstTime,
} from "../../../../components/dashboard/DashboardParts.jsx";

const POLL = 5000;
const API = "/api/analytics/dashboard/templates";
const KIND = { INDUSTRY: "업종 템플릿", PLATFORM: "플랫폼 템플릿" };
/** DB에 남은 "목데이터:" 머리말은 화면에 보이지 않게 뗍니다. */
const reasonText = (reason) => (reason ?? "").replace(/^목데이터:\s*/, "") || "사유 없음";
const total = (s) => s.draft + s.inReview + s.rejected + s.approved;
const pageOf = (row) => (row.kind === "INDUSTRY" ? "업종 템플릿" : "플랫폼 관리");

function useTemplates() {
  return useLiveData(API, POLL);
}

export function RegisterDashboard({ navigate }) {
  const { data, error, loading, refreshedAt, reload } = useTemplates();
  const registering = useListPagination(data?.registering?.length ?? 0, "registering");
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;
  const { industry: ind, platform: plt } = data;
  const sum = (key) => ind[key] + plt[key];

  return (
    <div className="dash">
      <DashHead
        title="대시보드"
        badge="등록 담당"
        tone="purple"
        desc="템플릿 작성과 플랫폼 등록이 어디까지 왔는지, 보완할 건이 무엇인지 봅니다."
      >
        <LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />
      </DashHead>

      {sum("rejected") > 0 ? (
        <Notice tone="orange" icon="alert">
          <b>반려된 템플릿 {count(sum("rejected"))}</b>
          <span className="sep">|</span>
          <span className="dashboard-notice-counts">
            <span>
              업종 <strong>{ind.rejected}건</strong>
            </span>
            <span>
              플랫폼 <strong>{plt.rejected}건</strong>
            </span>
          </span>
          <small>반려 사유를 확인하고 수정해서 다시 심사 요청하세요.</small>
        </Notice>
      ) : (
        <Notice tone="green" icon="check">
          반려된 템플릿이 없습니다.
        </Notice>
      )}

      <div className="dash-stats">
        <Stat
          label="작성 중 초안"
          value={count(sum("draft"))}
          note={
            <>
              <span>업종 {ind.draft}</span>
              <span>플랫폼 {plt.draft}</span>
              <span>심사 요청 전</span>
            </>
          }
          tone="blue"
          icon="pen"
          onClick={() => navigate("업종 템플릿")}
        />
        <Stat
          label="심사 요청함"
          value={count(sum("inReview"))}
          note={
            <>
              <span>업종 {ind.inReview}</span>
              <span>플랫폼 {plt.inReview}</span>
              <span>승인 담당 검토 중</span>
            </>
          }
          tone="purple"
          icon="send"
          onClick={() => navigate("업종 템플릿")}
        />
        <Stat
          label="반려 · 보완 필요"
          value={count(sum("rejected"))}
          note="사유 확인 후 다시 제출"
          tone="red"
          icon="alert"
          muted={!sum("rejected")}
          onClick={() => navigate("업종 템플릿")}
        />
        <Stat
          label="등록 중인 플랫폼"
          value={`${data.registering.length} 곳`}
          tone="orange"
          icon="layers"
          muted={!data.registering.length}
          note={data.registering.map((p) => p.industryName).join(" · ") || "등록 중인 플랫폼 없음"}
          onClick={() => navigate("플랫폼 관리")}
        />
      </div>

      <OnboardingRequestsCard />

      <div className="dash-row r-2-1">
        <Card
          title="템플릿 진행 단계"
          action={
            <span className="dash-muted">
              업종 {total(ind)} + 플랫폼 {total(plt)} · 전체
            </span>
          }
        >
          <div className="dash-steps">
            <Step
              tone="blue"
              icon="pen"
              label="작성 중"
              value={sum("draft")}
              note={
                <>
                  <span>업종 {ind.draft}</span>
                  <span>플랫폼 {plt.draft}</span>
                </>
              }
              onClick={() => navigate("업종 템플릿")}
            />
            <Step
              tone="purple"
              icon="send"
              label="심사 요청"
              value={sum("inReview")}
              note="승인 담당 검토 중"
              onClick={() => navigate("업종 템플릿")}
            />
            <Step
              tone="red"
              icon="alert"
              label="반려 · 보완"
              value={sum("rejected")}
              note="사유 확인 후 다시 제출"
              onClick={() => navigate("업종 템플릿")}
            />
            <Step
              tone="green"
              icon="check"
              label="승인 · 사용 중"
              value={sum("approved")}
              note={
                <>
                  <span>업종 {ind.approved}</span>
                  <span>플랫폼 {plt.approved}</span>
                </>
              }
              onClick={() => navigate("플랫폼 관리")}
            />
          </div>
          <div className="dash-foot">
            <DIcon name="bell" size={14} />
            반려된 템플릿은 수정하면 새 버전으로 다시 "심사 요청"에 들어갑니다.
          </div>
          <div className="panel-title" style={{ margin: "18px 0 0" }}>
            <h3>
              등록 중인 플랫폼 <span className="dash-muted">플랫폼 상태가 등록 초안인 곳</span>
            </h3>
            <LinkText onClick={() => navigate("플랫폼 관리")}>플랫폼 관리</LinkText>
          </div>
          {data.registering.length === 0 ? (
            <Empty title="등록 중인 플랫폼이 없습니다" />
          ) : (
            <>
              <div className="list-page-tools">
                <PageSizeSelect value={registering.pageSize} onChange={registering.setPageSize} />
              </div>
              <div className="dash-grid-2" style={{ marginTop: 12 }}>
                {data.registering.slice(registering.start, registering.end).map((p) => (
                  <div key={p.platformId} className="dash-li">
                    <div>
                      <b>{p.name}</b>{" "}
                      <small style={{ display: "inline" }}>· {p.industryName}</small>
                      <small>
                        {p.industryTemplateReady
                          ? "승인된 업종 템플릿 있음"
                          : "이 업종은 승인된 업종 템플릿이 아직 없음"}
                      </small>
                    </div>
                    <div className="right">
                      <span className="status status-orange">등록 초안</span>
                      <br />
                      <LinkText onClick={() => navigate("플랫폼 관리")}>이어서 하기</LinkText>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination
                total={data.registering.length}
                page={registering.page}
                pageSize={registering.pageSize}
                onChange={registering.setPage}
              />
            </>
          )}
        </Card>
        <IndustryTable industries={data.industries} navigate={navigate} />
      </div>

      <Card title="보완할 템플릿" sub="반려된 건 · 최근 버전 순">
        {data.rejected.length === 0 ? (
          <Empty title="반려된 템플릿이 없습니다" />
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>구분</th>
                  <th>대상</th>
                  <th>버전</th>
                  <th>반려 사유</th>
                  <th>상태</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.rejected.map((r) => (
                  <tr key={`${r.kind}-${r.templateId}`} data-work-attention="error">
                    <td>{KIND[r.kind]}</td>
                    <td>
                      <b>{r.target}</b>
                      {r.kind === "PLATFORM" && <small>{r.industryName}</small>}
                    </td>
                    <td>
                      <small style={{ margin: 0 }}>{r.version}</small>
                    </td>
                    <td className="red wrap">{reasonText(r.reason)}</td>
                    <td>
                      <span className="status status-red">반려</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn"
                        onClick={() => navigate(pageOf(r))}
                      >
                        수정하기 ›
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export function ApproverDashboard({ navigate }) {
  const { data, error, loading, refreshedAt, reload } = useTemplates();
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;
  const { industry: ind, platform: plt } = data;
  const waiting = ind.inReview + plt.inReview;
  const latest = data.recent[0];
  const max = Math.max(...data.industries.map((i) => i.approved + i.inReview + i.rejected), 1);
  const empty = data.industries.filter((i) => i.approved + i.inReview + i.rejected + i.draft === 0);

  return (
    <div className="dash">
      <DashHead
        title="대시보드"
        badge="승인 담당"
        tone="green"
        desc="심사할 템플릿을 먼저 들어온 순서대로 처리하고, 최근 처리 결과를 봅니다."
      >
        <LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />
      </DashHead>

      {waiting > 0 ? (
        <Notice tone="blue" icon="bell">
          <b>심사 대기 {count(waiting)}</b>
          <span className="sep">|</span>
          <span className="dashboard-notice-counts">
            <span>
              업종 템플릿 <strong>{ind.inReview}건</strong>
            </span>
            <span>
              플랫폼 템플릿 <strong>{plt.inReview}건</strong>
            </span>
          </span>
          <small>승인하면 다음 정산부터 새 규칙이 적용됩니다.</small>
        </Notice>
      ) : (
        <Notice tone="green" icon="check">
          심사를 기다리는 템플릿이 없습니다.
        </Notice>
      )}

      <div className="dash-stats">
        <Stat
          label="심사 대기"
          value={count(waiting)}
          note={
            <>
              <span>업종 {ind.inReview}</span>
              <span>플랫폼 {plt.inReview}</span>
            </>
          }
          tone="orange"
          icon="clock"
          muted={!waiting}
          onClick={() => navigate("심사·승인")}
        />
        <Stat
          label="승인 · 사용 중"
          value={count(ind.approved + plt.approved)}
          note={
            <>
              <span>업종 {ind.approved}</span>
              <span>플랫폼 {plt.approved}</span>
            </>
          }
          tone="green"
          icon="check"
          onClick={() => navigate("플랫폼 관리")}
        />
        <Stat
          label="반려"
          value={count(ind.rejected + plt.rejected)}
          note={
            <>
              <span>업종 {ind.rejected}</span>
              <span>플랫폼 {plt.rejected}</span>
              <span>보완 대기</span>
            </>
          }
          tone="red"
          icon="alert"
          muted={!(ind.rejected + plt.rejected)}
        />
        <Stat
          label="최근 승인일"
          value={latest ? kstTime(latest.at).slice(0, 5) : "-"}
          tone="blue"
          icon="calendar"
          note={latest ? `${latest.target} ${KIND[latest.kind]}` : "승인 기록 없음"}
        />
      </div>

      <div className="dash-row r-1-1">
        <Card
          title="업종별 심사 현황"
          action={
            <span className="dash-legend">
              <span>
                <i style={{ background: "#fdba74" }} />
                대기
              </span>
              <span>
                <i style={{ background: "#4ade80" }} />
                승인
              </span>
              <span>
                <i style={{ background: "#fb7185" }} />
                반려
              </span>
            </span>
          }
        >
          {data.industries
            .filter((i) => i.approved + i.inReview + i.rejected > 0)
            .map((i) => (
              <div key={i.industryId} className="dash-hbar">
                <b>{i.name}</b>
                <span className="track">
                  <i style={{ width: `${(i.inReview / max) * 100}%`, background: "#fdba74" }} />
                  <i style={{ width: `${(i.approved / max) * 100}%`, background: "#4ade80" }} />
                  <i style={{ width: `${(i.rejected / max) * 100}%`, background: "#fb7185" }} />
                </span>
                <b>
                  대기 {i.inReview} · 승인 {i.approved} · 반려 {i.rejected}
                </b>
              </div>
            ))}
          <dl className="dash-kv template-kind-summary" style={{ margin: "24px 0 0" }}>
            <dt>업종 템플릿</dt>
            <dd>
              대기 {ind.inReview} · 승인 {ind.approved} · 반려 {ind.rejected}
            </dd>
            <dt>플랫폼 템플릿</dt>
            <dd>
              대기 {plt.inReview} · 승인 {plt.approved} · 반려 {plt.rejected}
            </dd>
          </dl>
        </Card>
        <Card
          title="최근 처리"
          sub="템플릿별 마지막 승인 기준"
          action={<LinkText onClick={() => navigate("심사·승인")}>심사·승인</LinkText>}
        >
          {data.recent.length === 0 ? (
            <Empty tone="gray" title="승인 기록이 없습니다" />
          ) : (
            <ul className="dash-tl">
              {data.recent.map((r) => (
                <li key={`${r.kind}-${r.templateId}`}>
                  <i className="ok" />
                  <span>
                    <span className="status status-green">승인</span>{" "}
                    <b>
                      {r.target} {KIND[r.kind]}
                    </b>
                    <small>{r.version}</small>
                  </span>
                  <time>{kstTime(r.at)}</time>
                </li>
              ))}
            </ul>
          )}
          <div className="dash-foot">
            <DIcon name="bell" size={14} />
            반려는 처리 시각이 저장되지 않아 이 목록에 나오지 않습니다.
          </div>
        </Card>
      </div>

      <Card title="심사할 템플릿" sub="먼저 들어온 순">
        {data.inReview.length === 0 ? (
          <Empty title="심사할 템플릿이 없습니다" />
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>구분</th>
                  <th>대상</th>
                  <th>버전</th>
                  <th>작성일</th>
                  <th>상태</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.inReview.map((r) => (
                  <tr key={`${r.kind}-${r.templateId}`} data-work-attention="warning">
                    <td>{KIND[r.kind]}</td>
                    <td>
                      <b>{r.target}</b>
                      {r.kind === "PLATFORM" && <small>{r.industryName}</small>}
                    </td>
                    <td>
                      <small style={{ margin: 0 }}>{r.version}</small>
                    </td>
                    <td>{r.at ? kstTime(r.at).slice(0, 5) : "-"}</td>
                    <td>
                      <span className="status status-orange">심사 대기</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dash-btn primary"
                        onClick={() => navigate("심사·승인")}
                      >
                        심사하기 ›
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Step({ tone, icon, label, value, note, onClick }) {
  return (
    <button type="button" className={`dash-step ${tone}`} onClick={onClick}>
      <div className="ic">
        <DIcon name={icon} size={20} />
      </div>
      <span>{label}</span>
      <b>{value}</b>
      <small>{note}</small>
    </button>
  );
}

function IndustryTable({ industries, navigate }) {
  return (
    <Card
      title="업종별 템플릿"
      action={<span className="dash-muted">사용 · 심사 · 반려 · 초안</span>}
    >
      <table className="dash-table">
        <thead>
          <tr>
            <th>업종</th>
            <th className="num">사용</th>
            <th className="num">심사</th>
            <th className="num">반려</th>
            <th className="num">초안</th>
          </tr>
        </thead>
        <tbody>
          {industries.map((i) =>
            i.approved + i.inReview + i.rejected + i.draft === 0 ? (
              <tr key={i.industryId}>
                <td data-quantity="true">
                  <b>{i.name}</b>
                  <small>
                    {i.registeringPlatforms
                      ? `등록 중 플랫폼 ${i.registeringPlatforms} 곳`
                      : "플랫폼 없음"}
                  </small>
                </td>
                <td colSpan={4} className="dash-muted">
                  업종 템플릿 없음 ·{" "}
                  <LinkText onClick={() => navigate("업종 템플릿")}>새로 작성</LinkText>
                </td>
              </tr>
            ) : (
              <tr key={i.industryId}>
                <td data-quantity="true">
                  <b>{i.name}</b>
                  <small>운영 중 플랫폼 {i.activePlatforms} 곳</small>
                </td>
                <td className="num green">
                  <b>{i.approved}</b>
                </td>
                <td className="num">{i.inReview}</td>
                <td className="num red">{i.rejected}</td>
                <td className="num">{i.draft}</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </Card>
  );
}
