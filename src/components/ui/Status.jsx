function Status({ children, tone }) {
  const inferred =
    tone ||
    (String(children).match(/완료|승인|정상|활성/)
      ? "green"
      : String(children).match(/실패|오류|반려/)
        ? "red"
        : String(children).match(/보류|대기|보완|확인/)
          ? "orange"
          : "blue");
  return <span className={`status status-${inferred}`}>{children}</span>;
}

export default Status;
