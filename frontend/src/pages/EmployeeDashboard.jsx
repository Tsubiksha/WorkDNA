import React, { useEffect, useState } from "react";
import api, { getStoredUser } from "../api";
import Badge from "../components/Badge";

const displayStatus = (task) => {
  if (task.status === "Completed") return "Completed";
  if ((task.latest_progress || 0) >= 80) return "Review";
  if (task.status === "Pending") return "To Do";
  return "In Progress";
};

const urgencyLabel = (deadline) => {
  const today = new Date();
  const due = new Date(deadline);
  const diff = Math.ceil((due.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) / 86400000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff <= 7) return "This Week";
  return due.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export default function EmployeeDashboard() {
  const user = getStoredUser();
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    api.get("/tasks").then(({ data }) => setTasks(data)).catch(() => setTasks([]));
    api.get("/teams").then(({ data }) => setTeams(data)).catch(() => setTeams([]));
    api.get("/notifications").then(({ data }) => setActivity(data.items || [])).catch(() => setActivity([]));
  }, []);

  const activeTasks = tasks.filter((task) => task.status !== "Completed");
  const primaryTeam = teams[0];
  const assignedPreview = [...activeTasks, ...tasks.filter((task) => task.status === "Completed")].slice(0, 6);
  const upcomingDeadlines = [...activeTasks]
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);
  const taskActivity = activity
    .filter((item) => [item.title, item.message].some((value) => String(value || "").toLowerCase().includes("task")))
    .slice(0, 5);

  return (
    <div className="workspace-page">
      <section className="workspace-hero employee-hero-clean">
        <div>
          <h2>Welcome back, {user?.name}</h2>
          <p>{user?.department || primaryTeam?.department || "Department pending"} / {primaryTeam?.name || "Team pending"} / {activeTasks.length} active tasks</p>
        </div>
        <span className="employee-active-count"><i>✓</i><small>Active Tasks</small><strong>{activeTasks.length}</strong></span>
      </section>

      <section className="workspace-panel">
        <div className="panel-title">
          <h3>Assigned Tasks</h3>
          <span>{assignedPreview.length} shown</span>
        </div>
        <div className="task-list-table simple">
          <div className="task-row head"><span>Task Name</span><span>Deadline</span><span>Priority</span><span>Status</span></div>
          {assignedPreview.map((task) => (
            <div className="task-row simple" key={task.id}>
              <strong>{task.title}<small>{task.description || task.category || "Assigned task"}</small></strong>
              <span className="due-tag">{urgencyLabel(task.deadline)}</span>
              <Badge>{task.priority}</Badge>
              <Badge>{displayStatus(task)}</Badge>
            </div>
          ))}
          {!assignedPreview.length && <p className="muted empty-line">No assigned tasks yet.</p>}
        </div>
      </section>

      <div className="workspace-grid">
        <section className="workspace-panel">
          <h3>Upcoming Deadlines</h3>
          <div className="deadline-list employee-deadline-list">
            {upcomingDeadlines.map((task) => (
              <div className="employee-deadline-row" key={task.id}>
                <div>
                  <strong>{task.title}</strong>
                  <small>Due: {urgencyLabel(task.deadline)}</small>
                </div>
                <Badge>{task.priority}</Badge>
              </div>
            ))}
            {!upcomingDeadlines.length && <p className="muted empty-line">No upcoming deadlines.</p>}
          </div>
        </section>
        <section className="workspace-panel">
          <h3>Recent Activity</h3>
          <div className="activity-feed employee-activity-feed">
            {taskActivity.map((item) => (
              <div className="activity-item employee-activity-item" key={item.id}>
                <span>{new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
              </div>
            ))}
            {!taskActivity.length && <p className="muted empty-line">No recent task updates.</p>}
          </div>
        </section>
        <section className="workspace-panel">
          <h3>Team Members</h3>
          <p>{primaryTeam?.name || "No team assigned"}</p>
          <div className="team-member-list compact employee-member-list">
            {(primaryTeam?.members || []).map((member, index) => (
              <div className="team-member-card employee-member-row" key={member.id}>
                <span className={`presence-dot ${index % 3 === 0 ? "offline" : "online"}`} />
                <div className="member-initials">{member.employee?.slice(0, 1)}</div>
                <div><strong>{member.employee}</strong><small>{member.role || "employee"}</small></div>
              </div>
            ))}
            {!(primaryTeam?.members || []).length && <p className="muted empty-line">No team members assigned yet.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
