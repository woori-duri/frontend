/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 공통 탐색뿐 아니라 업무 흐름, 정보 및 로그 제목에 사용하는 아이콘을 제공합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 업무 단계와 페이지 이동에 사용하는 공통 아웃라인 아이콘을 제공합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 공통 업무 탐색과 계정 동작에 아웃라인 아이콘을 제공합니다.
 */
function Icon({ name, size = 18 }) {
  const paths = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
    file: (
      <>
        <path d="M6 2h8l4 4v16H6z" />
        <path d="M14 2v5h5M9 12h6M9 16h6" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2" />
        <path d="M3 20c0-4 2-6 6-6s6 2 6 6M15 15c4 0 6 2 6 5" />
      </>
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    arrows: (
      <>
        <path d="M4 7h14l-3-3M20 17H6l3 3" />
      </>
    ),
    wallet: (
      <>
        <path d="M3 6h16v14H3z" />
        <path d="M3 9h16M15 13h7v4h-7z" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),
    bell: (
      <>
        <path d="M6 16h12l-2-3V9a4 4 0 0 0-8 0v4zM10 20h4" />
      </>
    ),
    "chevrons-right": <path d="m6 6 6 6-6 6m6-12 6 6-6 6" />,
    workflow: <path d="M3 4h6v6H3zM15 14h6v6h-6zM6 10v7h9m-3-3 3 3-3 3" />,
    "credit-card": <path d="M3 5h18v14H3zM3 10h18m-14 5h4" />,
    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0" />
      </>
    ),
    calculator: <path d="M5 3h14v18H5zM8 7h8m-8 5h1m3 0h1m3 0h1m-9 4h1m3 0h1m3 0h1" />,
    play: <path d="m8 5 12 7-12 7z" />,
    info: <path d="M12 11v5m0-8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />,
    activity: <path d="M3 12h4l3-7 4 14 3-7h4" />,
    alert: <path d="M12 8v5m0 3h.01M12 3 2 21h20z" />,
    chevron: <path d="m9 6 6 6-6 6" />,
    sparkles: (
      <path d="M10 3l2.2 6.8L19 12l-6.8 2.2L10 21l-2.2-6.8L1 12l6.8-2.2L10 3ZM19 3v6m-3-3h6m-3 10v4m-2-2h4" />
    ),
    trend: <path d="m3 17 6-6 4 4 8-8m-5 0h5v5" />,
    shield: <path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Zm0-14v4m0 4h.01" />,
    network: <path d="M3 3h5v5H3zM16 3h5v5h-5zM9 16h6v5H9zM8 6h8m-4 0v10" />,
    "arrow-up-right": <path d="M7 17 17 7M7 7h10v10" />,
    "arrow-up": <path d="M12 19V5m-6 6 6-6 6 6" />,
    "chevron-down": <path d="m6 9 6 6 6-6" />,
    user: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
      </>
    ),
    building: <path d="M3 21h18M5 21V5l10-2v18m4 0V9l-4-2M9 8h2m-2 4h2m-2 4h2" />,
    message: (
      <path d="M20 16a2 2 0 0 1-2 2H8l-4 3V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2zM8 9h8m-8 4h5" />
    ),
    logout: <path d="M10 4H5v16h5m4-4 4-4-4-4m-5 4h9" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name] || paths.file}
    </svg>
  );
}

export default Icon;
