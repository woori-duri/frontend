/**
 * 담당자: 김다윤
 * 날짜: 2026-11-29
 * 기능: safe-react의 시연 계정 정보를 보관하며 실제 인증에는 사용하지 않습니다.
 */
export const demoAccounts = [
  {
    user_id: 1,
    username: "admin",
    demoCredentialDigest: "0ead2060b65992dca4769af601a1b3a35ef38cfad2c2c465bb160ea764157c5d",
    role: "TEMPLATE_MANAGER",
    name: "작성 담당자",
  },
  {
    user_id: 2,
    username: "approver",
    demoCredentialDigest: "0ead2060b65992dca4769af601a1b3a35ef38cfad2c2c465bb160ea764157c5d",
    role: "APPROVER",
    name: "승인 담당자",
  },
];

/**
 * 담당자: 김다윤
 * 날짜: 2026-11-29
 * 기능: 시연 로그인 입력을 확인하고 자격 증명을 제외한 계정 정보만 반환합니다.
 */
export async function authenticateDemoAccount(username, password) {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(password),
  );
  const actual = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const account = demoAccounts.find(
    (entry) => entry.username === username.trim() && entry.demoCredentialDigest === actual,
  );
  if (!account) return null;
  const { demoCredentialDigest, ...identity } = account;
  return identity;
}
