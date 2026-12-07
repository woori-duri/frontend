/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 해시 대신 일반 URL 경로로 화면을 이동하고 기존 로그인·메뉴 동작을 유지합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 도입을 검토 중인 플랫폼이 로그인 없이 예상 정산 과정을 체험하는 공개 화면(#/trial)으로, 상단 바·제목 아래에 실제 승인 규칙으로 계산하는 체험 본문을 보여 줍니다.
 */
import { navigateTo } from "../../utils/navigation.js";
import WonBrand from "../../components/layout/WonBrand.jsx";
import TrialSimulator from "./TrialSimulator.jsx";

export default function PublicTrial() {
  return (
    <div className="app won-participant-shell public-trial">
      <header className="won-bank-header">
        <div className="won-header-inner">
          <WonBrand onClick={() => navigateTo("/login")} />
          <div className="won-header-actions">
            <a className="button button-ghost" href="/login">
              기업 정산 로그인
            </a>
          </div>
        </div>
      </header>
      <div className="workspace">
        <main>
          <div className="page-head">
            <div>
              <div className="breadcrumb">
                우리두리정산 <span>/</span> 도입 전 체험
              </div>
              <h1>정산 시스템을 만들지 않고, 바로 은행 정산을</h1>
              <p>
                우리 거래를 넣어 보면, 우리두리정산을 붙였을 때 거래가 어떻게 보관·정산되고 수수료가
                언제 들어오는지 바로 확인할 수 있습니다.
              </p>
            </div>
          </div>
          <TrialSimulator />
        </main>
      </div>
    </div>
  );
}
