import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import Badge from "../components/Badge";

const columns = ["To Do", "In Progress", "Review", "Completed"];

const mapStatus = (task) => {
  if (task.status === "Pending") return "To Do";
  if (task.status === "Completed") return "Completed";
  if ((task.latest_progress || 0) >= 80) return "Review";
  return "In Progress";
};

export default function TaskBoard() {
  const [tasks, setTasks] = useState([]);
  useEffect(() => { api.get("/tasks").then(({ data }) => setTasks(data)); }, []);

  const grouped = useMemo(() => {
    const result = Object.fromEntries(columns.map((column) => [column, []]));
    tasks.forEach((task) => result[mapStatus(task)].push(task));
    return result;
  }, [tasks]);

  return (
    <div className="page-stack">
      <div className="kanban-board employee-board">
        {columns.map((column) => (
          <section className="kanban-column" key={column}>
            <h4>{column}<span>{grouped[column].length}</span></h4>
            {grouped[column].map((task) => (
              <article className="kanban-card" key={task.id}>
                <strong>{task.title}</strong>
                <p>{task.description || task.category}</p>
                <div className="kanban-meta">
                  <Badge>{task.priority}</Badge>
                  <span>{new Date(task.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                </div>
                <div className="kanban-card-footer">
                  <span>Assigned by <strong>{task.assigned_by || task.manager || task.created_by || "Manager"}</strong></span>
                  <b>{task.latest_progress || 0}%</b>
                </div>
                <div className="progress-track"><span style={{ width: `${task.latest_progress || 0}%` }} /></div>
              </article>
            ))}
            {!grouped[column].length && <p className="muted empty-line">No tasks</p>}
          </section>
        ))}
      </div>
    </div>
  );
}
