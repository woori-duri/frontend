import { pageDescriptions } from "../../constants/navigation.js";
import Status from "../ui/Status.jsx";
import Button from "../ui/Button.jsx";

function PageHeader({ role, page, setDrawer }) {
  return (
    <div className="page-head">
      <div>
        <div className="breadcrumb">
          {/* 담당자: 최종관 / 날짜: 2026-12-06 / 기능: 서비스 이름을 프로젝트 이름인 우리두리정산으로 바로잡습니다. */}
          우리두리정산 <span>/</span> {page}
        </div>
        <h1>{page}</h1>
        <p>{pageDescriptions[page]}</p>
      </div>
      <div className="page-actions">
        <Status
          tone={role === "은행 관리자" ? "blue" : role === "플랫폼 운영자" ? "purple" : "green"}
        >
          {role}
        </Status>
        <Button variant="ghost" onClick={() => setDrawer("도움말")}>
          화면 안내
        </Button>
      </div>
    </div>
  );
}

export default PageHeader;
