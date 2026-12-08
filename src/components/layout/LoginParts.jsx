/**
 * 담당자: 최종관
 * 날짜: 2026-12-08
 * 기능: 은행과 기업 정산 로그인에 브랜드 소개, 입력 폼과 시연용 계정 아코디언을 제공합니다.
 */
import { DIcon } from "../dashboard/DashboardParts.jsx";
import { F, Input } from "../ui/BankControls.jsx";
import WonBrand from "./WonBrand.jsx";

export function LoginBranding({ titleId }) {
  return (
    <section className="bank-login-branding" aria-labelledby={titleId}>
      <svg
        aria-hidden="true"
        className="bank-login-brand-curve"
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
      >
        <path d="M0 83C365 80 685 12 1000 2V100H0Z" fill="#b8d9f5" fillOpacity=".5" />
      </svg>
      <WonBrand />
      <div className="bank-login-intro">
        <p className="bank-login-tagline">은행 중심의 B2B 통합 정산 플랫폼</p>
        <h2 id={titleId}>
          우리두리 <span>정산</span>
        </h2>
        <p className="bank-login-description">
          플랫폼과 판매자를 잇는 안전한 정산,
          <br />
          은행을 중심으로 정산 데이터의 새로운 가치를 만듭니다.
        </p>
        <ul className="bank-login-features">
          <li>
            <DIcon name="layers" size={17} />
            산업별 맞춤 정산
          </li>
          <li>
            <DIcon name="shield" size={17} />
            안전한 대금 지급
          </li>
          <li>
            <DIcon name="chart" size={17} />
            정산 데이터 분석
          </li>
        </ul>
      </div>
      <div className="bank-login-art">
        <img src="/branding/bank-login-mascots.webp" width="1400" height="700" alt="" />
      </div>
    </section>
  );
}

export function LoginForm({ login, setLogin, pw, setPw, signIn, err }) {
  return (
    <form
      className="bank-login-form"
      onSubmit={(e) => {
        e.preventDefault();
        signIn();
      }}
    >
      <F label="아이디">
        <span className="bank-login-input">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 21v-1a7 7 0 0 1 14 0v1" />
          </svg>
          <Input
            value={login}
            onChange={setLogin}
            autoComplete="username"
            placeholder="아이디를 입력해 주세요"
            required
          />
        </span>
      </F>
      <F label="비밀번호">
        <span className="bank-login-input">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <rect x="5" y="10" width="14" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          <Input
            value={pw}
            onChange={setPw}
            type="password"
            autoComplete="current-password"
            placeholder="비밀번호를 입력해 주세요"
            required
          />
        </span>
      </F>
      {err && (
        <p className="bank-login-error" role="alert">
          {err}
        </p>
      )}
      <button type="submit" className="btn primary bank-login-submit">
        로그인
      </button>
    </form>
  );
}

export function LoginAccounts({ children }) {
  return (
    <details className="bank-login-accounts">
      <summary>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5m0-8v.01" />
        </svg>
        시연용 계정 안내
        <svg className="bank-login-chevron" aria-hidden="true" viewBox="0 0 24 24">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </summary>
      <div className="bank-login-account-list">
        <strong>역할별 아이디</strong>
        {children}
      </div>
    </details>
  );
}
