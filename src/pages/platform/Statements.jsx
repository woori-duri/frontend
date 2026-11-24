import Statement from "../../components/settlement/Statement.jsx";

function Statements({ data, setDrawer }) {
  return <Statement data={data} merchant={false} setDrawer={setDrawer} />;
}

export default Statements;
