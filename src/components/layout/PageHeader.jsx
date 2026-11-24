import { pageDescriptions } from "../../constants/navigation.js";
import Status from "../ui/Status.jsx";
import Button from "../ui/Button.jsx";

function PageHeader({ role, page, setDrawer }) {
  return (
    <div className="page-head">
      <div>
        <div className="breadcrumb">
          우리SAFE정산 <span>/</span> {page}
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
