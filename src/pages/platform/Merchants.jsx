/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
import Status from "../../components/ui/Status.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";

function Merchants({ setDrawer }) {
  return (
    <Panel title="우리배달 입점사">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>입점사</th>
              <th>지역</th>
              <th>모의 수취 계좌</th>
              <th>정산 조건</th>
              <th>상태</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {[
              ["한강분식", "서울 영등포", "1002-***-3842"],
              ["봄날식당", "서울 마포", "1002-***-7914"],
            ].map((x) => (
              <tr key={x[0]}>
                <td>
                  <b>{x[0]}</b>
                </td>
                <td>{x[1]}</td>
                <td>{x[2]}</td>
                <td data-quantity="true">주 1회 · 수수료 10 %</td>
                <td>
                  <Status tone="green">정상</Status>
                </td>
                <td>
                  <Button variant="text" onClick={() => setDrawer(`${x[0]} 입점사 상세`)}>
                    상세·변경 요청
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export default Merchants;
