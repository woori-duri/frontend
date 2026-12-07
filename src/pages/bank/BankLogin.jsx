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
import { F, Input } from "../../components/ui/BankControls.jsx";
import WonBrand from "../../components/layout/WonBrand.jsx";
export default function BankLogin({ login, setLogin, pw, setPw, signIn, err }) {
  return (
    <div className="login">
      <div className="login-card">
        <WonBrand />
        <p className="muted">기업 정산 업무 콘솔</p>
        <h1>은행 담당자 로그인</h1>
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
          <div>등록 담당자: bank_register</div>
          <div>승인 담당자: bank_approver</div>
          <div>정산 담당자: bank_settlement</div>
          <div>전체 권한: super_admin</div>
        </div>
        <p className="muted">
          플랫폼·입점사는 <a href="/login">기업 정산 로그인</a>을 이용해 주세요.
        </p>
      </div>
    </div>
  );
}
