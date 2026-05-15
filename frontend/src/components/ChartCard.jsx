import React from "react";

export default function ChartCard({ title, children, aside }) {
  return (
    <section className="chart-card">
      <div className="card-heading">
        <h3>{title}</h3>
        {aside && <span>{aside}</span>}
      </div>
      <div className="chart-body">{children}</div>
    </section>
  );
}
