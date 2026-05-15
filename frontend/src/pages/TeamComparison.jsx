import React, { useEffect, useState } from "react";
import api from "../api";
import TeamComparisonChart from "../components/TeamComparisonChart";
import TeamTable from "../components/TeamTable";

export default function TeamComparison() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.get("/teams/comparison").then(({ data }) => setRows(data)); }, []);
  return (
    <div className="page-stack">
      <div className="ranking-row">
        {rows.slice(0, 3).map((row, index) => <div className="rank-card" key={row.team_id}><span>#{index + 1}</span><strong>{row.team}</strong><p>{row.team_efficiency_score} efficiency</p></div>)}
      </div>
      <TeamComparisonChart rows={rows} />
      <TeamTable rows={rows} />
    </div>
  );
}
