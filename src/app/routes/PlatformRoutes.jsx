import PlatformDashboard from "../../pages/platform/PlatformDashboard.jsx";
import Transactions from "../../pages/platform/Transactions.jsx";
import Merchants from "../../pages/platform/Merchants.jsx";
import Statements from "../../pages/platform/Statements.jsx";
import Inquiries from "../../pages/platform/Inquiries.jsx";
import Trial from "../../pages/platform/Trial.jsx";

const platformPages = {
  대시보드: PlatformDashboard,
  거래·정산: Transactions,
  "입점사 관리": Merchants,
  "정산 명세": Statements,
  "문의·보완 요청": Inquiries,
  "도입 전 체험": Trial,
};

function PlatformRoutes({ page, ...props }) {
  const Page = platformPages[page];
  return Page ? <Page {...props} /> : null;
}

export default PlatformRoutes;
