/**
 * 담당자: 김수아
 * 날짜: 2026-11-30
 * 기능: safe-react의 시연 계정 정보를 보관하며 실제 인증에는 사용하지 않습니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 로그인은 백엔드 API로 바뀌어 시연 로그인 확인 함수를 지웠고, 아래 목록은 메모리 초기 데이터용으로만 남깁니다.
 */
export const demoAccounts = [
  {
    user_id: 1,
    username: "admin",
    demoCredentialDigest: "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4",
    role: "TEMPLATE_MANAGER",
    name: "작성 담당자",
  },
  {
    user_id: 2,
    username: "approver",
    demoCredentialDigest: "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4",
    role: "APPROVER",
    name: "승인 담당자",
  },
];
