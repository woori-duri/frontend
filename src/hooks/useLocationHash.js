/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 주소의 # 부분이 바뀌면 화면을 다시 그리도록 현재 해시를 돌려줍니다(은행 로그인 ↔ 기업 로그인 링크 이동용).
 */
import { useEffect, useState } from "react";

export default function useLocationHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return hash;
}
