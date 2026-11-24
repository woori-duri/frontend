import { money } from "../../utils/format.js";
import Status from "../ui/Status.jsx";

function SettlementTable({ data, setDrawer }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>플랫폼 / 회차</th>
            <th>업종</th>
            <th>거래금액</th>
            <th>수수료</th>
            <th>입점사 지급</th>
            <th>상태</th>
            <th>최근 갱신</th>
          </tr>
        </thead>
        <tbody>
          <tr onClick={() => setDrawer("우리배달 회차 상세")}>
            <td>
              <b>우리배달</b>
              <small>2025년 6월 2차</small>
            </td>
            <td>배달</td>
            <td>{money(200000)}</td>
            <td>{money(20000)}</td>
            <td>{money(180000)}</td>
            <td>
              <Status>{data.roundState}</Status>
            </td>
            <td>오늘 10:16</td>
          </tr>
          <tr onClick={() => setDrawer("하늘여행 회차 상세")}>
            <td>
              <b>하늘여행</b>
              <small>2025년 6월 1차</small>
            </td>
            <td>여행/항공</td>
            <td>{money(4840000)}</td>
            <td>{money(242000)}</td>
            <td>{money(4598000)}</td>
            <td>
              <Status tone="green">완료</Status>
            </td>
            <td>어제 17:42</td>
          </tr>
          <tr onClick={() => setDrawer("우리메디 회차 상세")}>
            <td>
              <b>우리메디</b>
              <small>2025년 5월 월간</small>
            </td>
            <td>의약품</td>
            <td>{money(12340000)}</td>
            <td>{money(370200)}</td>
            <td>{money(11969800)}</td>
            <td>
              <Status>검토 중</Status>
            </td>
            <td>06.17 14:08</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default SettlementTable;
