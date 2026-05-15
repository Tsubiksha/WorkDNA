import React from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "./ChartCard";

export default function TeamComparisonChart({ rows }) {
  return (
    <ChartCard title="Team Performance Comparison">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="team" />
          <YAxis domain={[0, 100]} />
          <Tooltip />
          <Bar dataKey="team_efficiency_score" name="Efficiency" fill="#2563eb" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
