/**
 * 담당자: 김다윤
 * 날짜: 2026-12-09
 * 기능: 수치와 단위의 간격을 통일하고 수치 셀을 우측 정렬 대상으로 구분합니다.
 */
/**
 * 담당자: 최윤하
 * 날짜: 2026-12-08
 * 기능: 공통 정산 내역 표의 거래금액, 수수료와 입점사 지급액을 오른쪽으로 정렬합니다.
 */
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
            <th className="num">거래금액</th>
            <th className="num">수수료</th>
            <th className="num">입점사 지급</th>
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
            <td className="num" data-quantity="true">
              {money(200000)}
            </td>
            <td className="num" data-quantity="true">
              {money(20000)}
            </td>
            <td className="num" data-quantity="true">
              {money(180000)}
            </td>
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
            <td className="num" data-quantity="true">
              {money(4840000)}
            </td>
            <td className="num" data-quantity="true">
              {money(242000)}
            </td>
            <td className="num" data-quantity="true">
              {money(4598000)}
            </td>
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
            <td className="num" data-quantity="true">
              {money(12340000)}
            </td>
            <td className="num" data-quantity="true">
              {money(370200)}
            </td>
            <td className="num" data-quantity="true">
              {money(11969800)}
            </td>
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
