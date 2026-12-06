/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 일반 URL 이동과 브라우저 뒤로·앞으로 가기에 맞춰 현재 경로를 갱신합니다.
 */
import { useEffect, useState } from "react";
import { LOCATION_CHANGE_EVENT } from "../utils/navigation.js";

export default function useLocationPath() {
  const [path, setPath] = useState(() => window.location.pathname);
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener("popstate", update);
    window.addEventListener(LOCATION_CHANGE_EVENT, update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener(LOCATION_CHANGE_EVENT, update);
    };
  }, []);
  return path.replace(/\/+$/, "") || "/";
}
