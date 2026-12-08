/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 로그인한 은행 담당자의 역할에 맞는 대시보드(정산·등록·승인)를 고르고, 전체 권한 계정은 세 대시보드를 탭으로 바꿔 봅니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 담당자 선택 탭과 활성 대시보드를 하나의 화면 배치 영역에 표시합니다.
 */
import { useState } from "react";
import Tabs from "../../../../components/ui/Tabs.jsx";
import { isApprover, isOperator, isWriter } from "../../../../utils/bankPermissions.js";
import SettlementDashboard from "./SettlementDashboard.jsx";
import { ApproverDashboard, RegisterDashboard } from "./TemplateDashboards.jsx";

const TABS = [
  ["settlement", "정산 담당", isOperator, SettlementDashboard],
  ["register", "등록 담당", isWriter, RegisterDashboard],
  ["approver", "승인 담당", isApprover, ApproverDashboard],
];

export default function BankRoleDashboard({ user, navigate }) {
  const allowed = TABS.filter(([, , can]) => can(user));
  const [tab, setTab] = useState(allowed[0]?.[0]);
  if (!allowed.length) return null;
  const Current = (allowed.find(([key]) => key === tab) ?? allowed[0])[3];
  return (
    <div className="bank-role-dashboard">
      {allowed.length > 1 && (
        <Tabs
          items={allowed.map(([key, label]) => [key, label])}
          value={tab}
          onChange={setTab}
          label="대시보드 선택"
          className="dashboard-internal-tabs"
        />
      )}
      <Current key={tab} navigate={navigate} />
    </div>
  );
}
