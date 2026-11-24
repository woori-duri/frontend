/**
 * 담당자: 김다윤
 * 날짜: 2026-11-24
 * 기능: 원본 은행 담당자의 시연 계정 로그인 화면을 표시합니다.
 */
import { demoAccounts as users } from "../../data/demoAccounts.js";
import { F, Input } from "../../components/ui/BankControls.jsx";
export default function BankLogin({ login, setLogin, pw, setPw, setUser, err, setErr, go }) {
  return (
    <div className="login">
      <div className="login-card">
        <div className="brand login-brand">
          <span className="mark">W</span>우리SAFE정산
        </div>
        <p className="muted">기업 정산 업무 콘솔</p>
        <h1>은행 담당자 로그인</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const u = users.find((x) => x.username === login && x.password === pw);
            if (!u) return setErr("아이디 또는 비밀번호를 확인하세요.");
            setUser(u);
            setErr("");
            go("industry");
          }}
        >
          <F label="아이디">
            <Input value={login} onChange={setLogin} />
          </F>
          <F label="비밀번호">
            <Input value={pw} onChange={setPw} type="password" />
          </F>
          {err && <p className="error">{err}</p>}
          <button className="btn primary login-submit">로그인</button>
        </form>
        <div className="note">
          시연 계정 · admin / approver
          <br />
          공통 비밀번호: demo1234
          <br />
          프런트엔드 모의 인증 (실제 보안 기능 아님)
        </div>
      </div>
    </div>
  );
}
