/**
 * 담당자: 김다윤
 * 날짜: 2026-11-29
 * 기능: 사전 등록된 은행 시연 계정으로 로그인하고 입력과 결과를 표시합니다.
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
          <strong>시연 계정</strong>
          <div>작성 담당자: admin / demo1234</div>
          <div>승인 담당자: approver / demo1234</div>
        </div>
      </div>
    </div>
  );
}
