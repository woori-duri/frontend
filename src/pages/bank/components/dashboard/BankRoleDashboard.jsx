/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 로그인한 은행 담당자의 역할에 맞는 대시보드(정산·등록·승인)를 고르고, 전체 권한 계정은 세 대시보드를 탭으로 바꿔 봅니다.
 */
import { useState } from "react";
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
    <>
      {allowed.length > 1 && (
        <div className="dash-tabs" role="tablist" aria-label="대시보드 선택">
          {allowed.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "on" : ""}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <Current key={tab} navigate={navigate} />
    </>
  );
}
