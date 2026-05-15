import React from "react";
import Badge from "./Badge";

export default function TeamTable({ rows }) {
  if (!rows.length) return <div className="empty-card">No team performance data yet.</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Team</th>
            <th>Health</th>
            <th>Tasks</th>
            <th>Completed</th>
            <th>Delayed</th>
            <th>Avg Progress</th>
            <th>Efficiency</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.team_id}>
              <td><strong>{row.team}</strong><span className="muted-cell">{row.department}</span></td>
              <td><Badge>{row.health_status}</Badge></td>
              <td>{row.total_tasks}</td>
              <td>{row.completed_tasks}</td>
              <td>{row.delayed_tasks}</td>
              <td><div className="progress-track"><span style={{ width: `${row.average_completion}%` }} /></div>{row.average_completion}%</td>
              <td>{row.team_efficiency_score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
