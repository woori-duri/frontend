import { menus } from "../../constants/navigation.js";
import Icon from "../ui/Icon.jsx";

function Sidebar({ role, page, mobileOpen, navigate }) {
  const icons = ["grid", "file", "users", "check", "arrows", "wallet", "chart"];
  return (
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand">
        <span className="brand-mark">W</span>
        <div>
          {/* 담당자: 최종관 / 날짜: 2026-12-06 / 기능: 서비스 이름을 프로젝트 이름인 우리두리정산으로 바로잡습니다. */}
          <b>우리두리정산</b>
          <small>기업 정산 업무 콘솔</small>
        </div>
      </div>
      <div className="demo-label">시연 환경 · 모의 데이터</div>
      <nav>
        {menus[role].map((item, i) => (
          <button
            key={item}
            className={page === item ? "active" : ""}
            onClick={() => navigate(item)}
          >
            <Icon name={icons[i] || "file"} />
            <span>{item}</span>
            {item === "심사·승인" && <em>3</em>}
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">
        <Icon name="check" />
        <div>
          <b>모의 시스템 정상</b>
          <small>마지막 갱신 10:16</small>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
