/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 해시 대신 일반 URL 경로로 화면을 이동하고 기존 로그인·메뉴 동작을 유지합니다.
 */
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./styles/app.css";
import { migrateLegacyHash } from "./utils/navigation.js";

migrateLegacyHash();
window.addEventListener("hashchange", migrateLegacyHash);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
