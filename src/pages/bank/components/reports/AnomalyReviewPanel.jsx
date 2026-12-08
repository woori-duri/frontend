/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 이상징후 상세의 금액 차이 열에 공통 숫자 정렬을 적용합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 선택한 플랫폼 경보의 탐지 점수와 입점사별 기준 대비 변동을 우측 검토 패널에 표시합니다.
 */
import { useEffect, useId, useRef } from "react";
import Button from "../../../../components/ui/Button.jsx";
import { reportLabel } from "../../../../utils/reportLabels.js";

export default function AnomalyReviewPanel({ alert, title, Table, format, onClose }) {
  const dialog = useRef(null);
  const titleId = useId();
  const amountLabel = alert.family === "cancel" ? "취소금액" : "결제금액";
  const signed = (value, formatter) => `${value > 0 ? "+" : ""}${formatter(value)}`;

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="drawer report-anomaly-panel"
      aria-labelledby={titleId}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
    >
      <header className="drawer-head">
        <div>
          <small>검토 필요</small>
          <h2 id={titleId}>{title}</h2>
        </div>
        <form method="dialog">
          <Button type="submit" variant="secondary">
            닫기
          </Button>
        </form>
      </header>
      <div className="drawer-body report-anomaly-panel-body">
        <p>모델이 찾아낸 패턴 변화로, 추가 확인이 필요한 항목입니다.</p>
        <dl className="report-anomaly-facts">
          <div>
            <dt>평가 기준일</dt>
            <dd>{alert.date}</dd>
          </div>
          <div>
            <dt>업종</dt>
            <dd>{reportLabel(alert.industry)}</dd>
          </div>
          <div>
            <dt>플랫폼</dt>
            <dd>{alert.platform_id}</dd>
          </div>
          <div>
            <dt>탐지 점수</dt>
            <dd>{alert.score.toFixed(3)}</dd>
          </div>
        </dl>
        <section aria-label="평소 패턴과의 차이">
          <h3>평소 패턴과의 차이</h3>
          {alert.contributors.length ? (
            <>
              <p>
                최근 7일과 직전 참조 구간을 7일로 환산한 값을 비교합니다. 변동에 기여한 상위
                입점사를 표시합니다.
              </p>
              <Table
                numericColumns={[1]}
                columns={["입점사", `${amountLabel} 차이`, "건수 차이", "절대 금액 변동 비중"]}
                rows={alert.contributors.map((row) => ({
                  key: row.merchant_id,
                  cells: [
                    row.merchant_id,
                    signed(row.amount_delta, format.won),
                    signed(row.count_delta, format.count),
                    format.ratio(row.share),
                  ],
                }))}
              />
            </>
          ) : (
            <p>응답에 입점사별 변동 지표가 없습니다.</p>
          )}
        </section>
      </div>
    </dialog>
  );
}
