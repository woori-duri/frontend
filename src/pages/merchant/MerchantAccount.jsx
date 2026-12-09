/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 오류 표시에서 기존 데이터 조회를 다시 실행하도록 연결합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 입점자의 지급 계좌 화면에서 로그인한 입점사의 등록 계좌(은행·예금주·확인 상태, 번호 제외), 계약 조건, 이 계좌로 받은 금액과 다음 입금을 실데이터로 보여 줍니다.
 */
import useLiveData from "../../hooks/useLiveData.js";
import {
  Card,
  LiveBadge,
  LoadState,
  Stat,
  day,
  won,
} from "../../components/dashboard/DashboardParts.jsx";

const POLL = 15000;
const ACCOUNT_STATUS = { ACTIVE: "사용 중", SUSPENDED: "정지", CLOSED: "해지" };

export default function MerchantAccount({ navigate }) {
  const { data, error, loading, refreshedAt, reload } = useLiveData(
    "/api/analytics/merchant/account",
    POLL,
  );
  if (!data) return <LoadState loading={loading} error={error} data={data} onRetry={reload} />;
  const usable = data.accountVerified && data.accountStatus === "ACTIVE";

  return (
    <div className="dash">
      <div className="dash-stats three">
        <Stat
          label="이 계좌로 받은 금액"
          value={won(data.receivedAmount)}
          tone="green"
          icon="check"
          note={`${data.receivedCount.toLocaleString("ko-KR")} 건 · 마지막 ${data.lastPaidDate ? day(data.lastPaidDate) : "-"}`}
          onClick={() => navigate("정산 명세서")}
        />
        <Stat
          label="받을 예정"
          value={won(data.dueAmount)}
          tone="blue"
          icon="calendar"
          note={`${data.dueCount.toLocaleString("ko-KR")} 건 · 다음 ${data.nextDate ? day(data.nextDate) : "-"}`}
          onClick={() => navigate("정산 예정·내역")}
        />
        <Stat
          label="지급 상태"
          value={usable ? "지급 가능" : "확인 필요"}
          tone={usable ? "green" : "red"}
          icon="shield"
          note={usable ? "은행 계좌 확인 완료" : "계좌 확인 전에는 지급이 보류됩니다"}
        />
      </div>

      <div className="dash-row r-1-1">
        <Card
          title="등록된 지급 계좌"
          sub={data.merchantName}
          action={<LiveBadge refreshedAt={refreshedAt} error={error} seconds={POLL / 1000} />}
        >
          <dl className="dash-kv">
            <dt>은행</dt>
            <dd>{data.bankName ?? "-"}</dd>
            <dt>예금주</dt>
            <dd>{data.accountHolder ?? "-"}</dd>
            <dt>계좌번호</dt>
            <dd>보안을 위해 화면에 표시하지 않습니다</dd>
            <dt>계좌 확인</dt>
            <dd>
              <span className={`status status-${data.accountVerified ? "green" : "red"}`}>
                {data.accountVerified ? "확인됨" : "확인 필요"}
              </span>
            </dd>
            <dt>계좌 상태</dt>
            <dd>{ACCOUNT_STATUS[data.accountStatus] ?? data.accountStatus ?? "-"}</dd>
          </dl>
          <div className="dash-hint blue">
            계좌 변경은 즉시 적용되지 않습니다. 은행이 새 계좌를 확인한 뒤 다음 정산부터 적용되며,
            변경 요청은 문의·이의제기로 남겨 주세요.
          </div>
        </Card>

        <Card title="정산 조건" sub={`${data.platformName} 계약`}>
          <dl className="dash-kv">
            <dt>입점사 코드</dt>
            <dd>{data.merchantCode}</dd>
            <dt>거래 상태</dt>
            <dd>{data.merchantStatus === "ACTIVE" ? "정상 거래" : "거래 정지"}</dd>
            <dt>계약 버전</dt>
            <dd>{data.contractVersion ?? "-"}</dd>
            <dt>플랫폼 수수료</dt>
            <dd>{data.feeRate ?? "-"}</dd>
            <dt>지급 규칙</dt>
            <dd>{data.payoutRule ?? "-"}</dd>
          </dl>
          <div className="dash-hint">
            지급일이 토·일이면 은행이 송금하지 않아 다음 영업일에 입금됩니다.
          </div>
        </Card>
      </div>
    </div>
  );
}
