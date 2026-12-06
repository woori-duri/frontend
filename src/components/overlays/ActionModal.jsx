import Icon from "../ui/Icon.jsx";
import Button from "../ui/Button.jsx";

function ActionModal({ title, reason, setReason, onClose, onConfirm }) {
  const needsReason = title.includes("보완") || title.includes("반려");
  return (
    <div className="modal-wrap">
      <button className="modal-scrim" onClick={onClose} />
      <div className="modal">
        <div className="modal-icon">
          <Icon name={title.includes("반려") ? "bell" : "check"} size={24} />
        </div>
        <h2>{title}</h2>
        <p>
          {needsReason
            ? "요청자에게 전달할 사유와 다음 조치를 쉬운 표현으로 적어 주세요."
            : "검토한 내용과 적용 범위를 확인하고 처리합니다."}
        </p>
        {needsReason && (
          <label>
            <span>
              처리 사유 <em>필수</em>
            </span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="예: 수수료 허용 범위를 확인한 뒤 다시 요청해 주세요."
            />
          </label>
        )}
        <div className="button-row">
          <Button variant="ghost" onClick={onClose}>
            취소
          </Button>
          <Button variant={title.includes("반려") ? "danger" : "primary"} onClick={onConfirm}>
            확인
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ActionModal;
