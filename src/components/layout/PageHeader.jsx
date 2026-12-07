/**
 * 담당자: 최윤하
 * 날짜: 2026-12-07
 * 기능: 역할별 화면에 공통 제목, 설명과 도움말 동작을 표시합니다.
 */
import { pageDescriptions } from "../../constants/navigation.js";
import Button from "../ui/Button.jsx";

function PageHeader({ page, setDrawer }) {
  return (
    <div className="page-head">
      <div>
        <h1>{page}</h1>
        <p>{pageDescriptions[page]}</p>
      </div>
      <div className="page-actions">
        <Button variant="ghost" onClick={() => setDrawer("도움말")}>
          화면 안내
        </Button>
      </div>
    </div>
  );
}

export default PageHeader;
