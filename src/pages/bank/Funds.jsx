import { money } from "../../utils/format.js";
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";

function Funds({ data, setDrawer }) {
  const accountRows = [
    ["정산 수취 계좌", "우리 1002-***-5501", data.receivingBalance, 0],
    ["플랫폼 수수료 계좌", "우리 1002-***-1201", data.payments[0].state === "완료" ? 20000 : 0, 0],
    ["한강분식 입점 계좌", "우리 1002-***-3842", data.payments[1].state === "완료" ? 100000 : 0, 0],
    ["봄날식당 입점 계좌", "우리 1002-***-7914", data.payments[2].state === "완료" ? 80000 : 0, 0],
  ];
  return (
    <>
      <div className="notice blue">
        <b>모의 계정계</b>
        <span>
          실제 은행 연결이나 송금 없이 지급 단위의 출금·입금·원장을 함께 기록합니다. 같은 지급 ID와
          내용은 기존 결과를 반환해 중복 이동을 막습니다.
        </span>
      </div>
      <div className="account-grid">
        {accountRows.map((a) => (
          <Panel key={a[0]}>
            <div className="account-card">
              <span>{a[0]}</span>
              <small>{a[1]}</small>
              <b>{money(a[2])}</b>
              <div>
                <span>보류액 {money(a[3])}</span>
                <span>가용 {money(a[2] - a[3])}</span>
              </div>
            </div>
          </Panel>
        ))}
      </div>
      <Panel
        title="거래 원장"
        action={
          <Button variant="ghost" onClick={() => setDrawer("지급 ID 진단")}>
            개발용 지급 진단
          </Button>
        }
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>시각</th>
                <th>거래 내용</th>
                <th>입금</th>
                <th>출금</th>
                <th>거래 후 잔액</th>
                <th>연결 상태</th>
              </tr>
            </thead>
            <tbody>
              {data.ledger.map((l, i) => (
                <tr key={i}>
                  <td>{l.time}</td>
                  <td>
                    <b>{l.label}</b>
                    <small>{i ? "원장·지급 결과 연결됨" : "입금 ID PG-IN-250618-01"}</small>
                  </td>
                  <td className="positive">{l.amount > 0 ? money(l.amount) : "—"}</td>
                  <td>{l.amount < 0 ? money(-l.amount) : "—"}</td>
                  <td>
                    <b>{money(l.balance)}</b>
                  </td>
                  <td>
                    <Status tone="green">정상 반영</Status>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

export default Funds;
