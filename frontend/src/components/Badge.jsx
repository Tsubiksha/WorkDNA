import React from "react";
import { roleLabel } from "../roleUtils";

const palettes = {
  admin: "purple",
  manager: "blue",
  employee: "green",
  Admin: "purple",
  Manager: "blue",
  Employee: "green",
  Completed: "green",
  "In Progress": "blue",
  Pending: "gray",
  Delayed: "red",
  "To Do": "gray",
  Review: "amber",
  Blocked: "red",
  High: "red",
  Medium: "amber",
  Low: "green",
  Active: "green",
  Dropping: "red",
  Stable: "blue",
  Improving: "green",
  Healthy: "green",
  Balanced: "blue",
  Overloaded: "amber",
  "High Load": "amber",
  Critical: "red",
  "Needs Manager": "amber",
};

export default function Badge({ children }) {
  const label = ["admin", "manager", "employee"].includes(children) ? roleLabel(children) : children;
  return <span className={`badge ${palettes[children] || "gray"}`}>{label}</span>;
}
