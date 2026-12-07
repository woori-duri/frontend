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
import { F, Input } from "../../components/ui/BankControls.jsx";
import WonBrand from "../../components/layout/WonBrand.jsx";

export default function BusinessLogin({ login, setLogin, pw, setPw, signIn, err }) {
  return (
    <div className="bank-console">
      <div className="login">
        <div className="login-card">
          <WonBrand />
          <p className="muted">플랫폼·입점사 정산 서비스</p>
          <h1>기업 정산 로그인</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              signIn();
            }}
          >
            <F label="아이디">
              <Input value={login} onChange={setLogin} autoComplete="username" required />
            </F>
            <F label="비밀번호">
              <Input
                value={pw}
                onChange={setPw}
                type="password"
                autoComplete="current-password"
                required
              />
            </F>
            {err && <p className="error">{err}</p>}
            <button className="btn primary login-submit">로그인</button>
          </form>
          <div className="note">
            <strong>역할별 아이디</strong>
            <div>플랫폼 운영자: platform_air</div>
            <div>입점사: merchant_air</div>
          </div>
          <a className="login-trial" href="/trial">
            <b>도입을 검토 중인 플랫폼이신가요?</b>
            <span>로그인 없이 예상 정산 과정을 미리 체험해 보세요 →</span>
          </a>
          <p className="muted">
            은행 담당자는 <a href="/bank/login">은행 업무 로그인</a>을 이용해 주세요.
          </p>
        </div>
      </div>
    </div>
  );
}
