/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: 해시 대신 일반 URL 경로로 화면을 이동하고 기존 로그인·메뉴 동작을 유지합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-06
 * 기능: 플랫폼 운영자와 입점사 사장님이 쓰는 기업 정산 로그인 화면을 표시하고(은행 로그인과 같은 모양), 도입을 검토 중인 플랫폼에게 로그인 없는 도입 전 체험 링크를 안내합니다.
 */
/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 기업 정산 로그인에서 공통 폼을 왼쪽에 배치하고 은행 로그인과 공개 체험 링크를 안내합니다.
 */
import { LoginAccounts, LoginBranding, LoginForm } from "../../components/layout/LoginParts.jsx";

export default function BusinessLogin({ login, setLogin, pw, setPw, signIn, err }) {
  return (
    <div className="bank-console">
      <main className="bank-login business-login">
        <LoginBranding titleId="business-login-brand-title" />
        <section className="bank-login-panel" aria-labelledby="business-login-title">
          <div className="bank-login-content">
            <div className="bank-login-heading">
              <p className="bank-login-eyebrow">우리두리정산 · 기업 정산 서비스</p>
              <h1 id="business-login-title">기업 정산 로그인</h1>
              <p className="bank-login-description">플랫폼·입점사 업무 계정으로 로그인해 주세요.</p>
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
              <p>은행 담당자이신가요?</p>
              <a href="/bank/login">
                은행 업무 로그인 <span aria-hidden="true">→</span>
              </a>
            </div>
            <LoginAccounts>
              <div>플랫폼 운영자: platform_air</div>
              <div>입점사: merchant_air</div>
            </LoginAccounts>
            <div className="business-login-trial">
              <p>도입을 검토 중인 플랫폼이신가요?</p>
              <a href="/trial">
                로그인 없이 예상 정산 과정을 미리 체험해 보세요 <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
