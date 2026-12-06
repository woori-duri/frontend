function Timeline({ current = 4 }) {
  const items = ["자료 수신", "3자 대사", "배분 계산", "은행 승인", "모의 지급", "정산 완료"];
  return (
    <div className="timeline">
      {items.map((item, i) => (
        <div
          className={`timeline-item ${i < current ? "done" : i === current ? "current" : ""}`}
          key={item}
        >
          <span>{i < current ? "✓" : i + 1}</span>
          <div>
            <b>{item}</b>
            <small>
              {i < current
                ? `06.18 ${["09:00", "09:04", "09:08", "10:12", "10:15", "10:16"][i]}`
                : i === current
                  ? "현재 단계"
                  : "대기"}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}

export default Timeline;
