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
import { DIcon } from "../../components/dashboard/DashboardParts.jsx";
import { F, Input } from "../../components/ui/BankControls.jsx";
import WonBrand from "../../components/layout/WonBrand.jsx";

export default function BankLogin({ login, setLogin, pw, setPw, signIn, err }) {
  return (
    <main className="bank-login">
      <section className="bank-login-branding" aria-labelledby="bank-login-brand-title">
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
          <h2 id="bank-login-brand-title">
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
      <section className="bank-login-panel" aria-labelledby="bank-login-title">
        <div className="bank-login-content">
          <div className="bank-login-heading">
            <p className="bank-login-eyebrow">우리두리정산 · 은행 업무 콘솔</p>
            <h1 id="bank-login-title">은행 담당자 로그인</h1>
            <p className="bank-login-description">업무 계정으로 로그인해 주세요.</p>
          </div>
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
          <div className="bank-login-switch">
            <p>플랫폼·입점사 담당자이신가요?</p>
            <a href="/login">
              기업 정산 로그인 <span aria-hidden="true">→</span>
            </a>
          </div>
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
              <div>등록 담당자: bank_register</div>
              <div>승인 담당자: bank_approver</div>
              <div>정산 담당자: bank_settlement</div>
              <div>전체 권한: super_admin</div>
            </div>
          </details>
        </div>
      </section>
    </main>
  );
}
