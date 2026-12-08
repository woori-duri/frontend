/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 해시 대신 일반 URL 경로로 화면을 이동하고 기존 로그인·메뉴 동작을 유지합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-11-30
 * 기능: 사전 등록된 은행 시연 계정으로 로그인하고 입력과 결과를 표시합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-05
 * 기능: 백엔드에 등록된 은행 담당자 계정으로 로그인하고, 역할별 아이디와 기업 로그인 이동 링크를 안내합니다(비밀번호는 표시하지 않음).
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-08
 * 기능: 은행 로그인과 브랜드 콘텐츠를 표시하고 캐릭터 뒤에 장식용 곡면을 배치합니다.
 */
/**
 * 담당자: 김수아
 * 날짜: 2026-12-08
 * 기능: 은행 담당자 로그인에서 공통 브랜드 영역과 로그인 폼을 사용합니다.
 */
import { LoginAccounts, LoginBranding, LoginForm } from "../../components/layout/LoginParts.jsx";

export default function BankLogin({ login, setLogin, pw, setPw, signIn, err }) {
  return (
    <main className="bank-login">
      <LoginBranding titleId="bank-login-brand-title" />
      <section className="bank-login-panel" aria-labelledby="bank-login-title">
        <div className="bank-login-content">
          <div className="bank-login-heading">
            <p className="bank-login-eyebrow">우리두리정산 · 은행 업무 콘솔</p>
            <h1 id="bank-login-title">은행 담당자 로그인</h1>
            <p className="bank-login-description">업무 계정으로 로그인해 주세요.</p>
          </div>
          <LoginForm
            login={login}
            setLogin={setLogin}
            pw={pw}
            setPw={setPw}
            signIn={signIn}
            err={err}
          />
          <div className="bank-login-switch">
            <p>플랫폼·입점사 담당자이신가요?</p>
            <a href="/login">
              기업 정산 로그인 <span aria-hidden="true">→</span>
            </a>
          </div>
          <LoginAccounts>
            <div>등록 담당자: bank_register</div>
            <div>승인 담당자: bank_approver</div>
            <div>정산 담당자: bank_settlement</div>
            <div>전체 권한: super_admin</div>
          </LoginAccounts>
        </div>
      </section>
    </main>
  );
}
