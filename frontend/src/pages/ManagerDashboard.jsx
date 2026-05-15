import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import Badge from "../components/Badge";

const todayStart = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const daysUntil = (dateValue) => {
  const due = new Date(dateValue);
  due.setHours(0, 0, 0, 0);
  return Math.ceil((due - todayStart()) / 86400000);
};

const dueLabel = (dateValue) => {
  const diff = daysUntil(dateValue);
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return "Due today";
  if (diff === 1) return "Tomorrow";
  return new Date(dateValue).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const displayStatus = (task) => {
  if (task.status === "Completed") return "Completed";
  if (task.status === "Review" || (task.latest_progress || 0) >= 80) return "Review";
  if (task.status === "Pending") return "To Do";
  return task.status || "In Progress";
};

const isActiveTask = (task) => !["Completed", "Draft"].includes(task.status);

export default function ManagerDashboard() {
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    api.get("/tasks").then(({ data }) => setTasks(data)).catch(() => setTasks([]));
    api.get("/teams").then(({ data }) => setTeams(data)).catch(() => setTeams([]));
    api.get("/notifications").then(({ data }) => setNotifications(data.items || [])).catch(() => setNotifications([]));
  }, []);

  const activeTasks = tasks.filter(isActiveTask);
  const pendingReviews = tasks.filter((task) => displayStatus(task) === "Review" && task.status !== "Completed");
  const delayedTasks = tasks.filter((task) => task.status !== "Completed" && daysUntil(task.deadline) < 0);
  const dueTodayTasks = activeTasks.filter((task) => daysUntil(task.deadline) === 0);
  const dueThisWeekTasks = activeTasks.filter((task) => {
    const diff = daysUntil(task.deadline);
    return diff >= 0 && diff <= 7;
  });
  const teamMembers = teams.reduce((sum, team) => sum + (team.member_count || (team.members || []).length || 0), 0);
  const unreadMessages = notifications.filter((item) => !item.read_at && String(item.type || item.title || "").toLowerCase().includes("message")).length;

  const priorityTasks = [...activeTasks]
    .sort((a, b) => {
      const priorityWeight = { High: 0, Medium: 1, Low: 2 };
      return (priorityWeight[a.priority] ?? 3) - (priorityWeight[b.priority] ?? 3) || daysUntil(a.deadline) - daysUntil(b.deadline);
    })
    .slice(0, 6);

  const teamOverview = useMemo(() => teams.map((team) => {
    const memberIds = (team.members || []).map((member) => member.employee_id);
    const teamTasks = tasks.filter((task) => task.team_id === team.id || task.team === team.name || memberIds.includes(task.assigned_to));
    const completed = teamTasks.filter((task) => task.status === "Completed").length;
    const active = teamTasks.filter(isActiveTask).length;
    const delayed = teamTasks.filter((task) => task.status !== "Completed" && daysUntil(task.deadline) < 0).length;
    const completion = teamTasks.length ? Math.round((completed / teamTasks.length) * 100) : (team.performance?.average_completion || 0);
    return {
      id: team.id,
      name: team.name,
      lead: team.lead || "Open",
      members: team.member_count || (team.members || []).length,
      active,
      delayed,
      completion,
      status: delayed ? "Delayed" : active > Math.max(6, (team.member_count || 1) * 2) ? "High Load" : "Healthy",
    };
  }), [teams, tasks]);

  const recentActivity = [
    ...tasks.slice(-8).map((task) => ({
      id: `task-${task.id}`,
      title: task.status === "Completed" ? "Task completed" : displayStatus(task) === "Review" ? "Review submitted" : "Task updated",
      detail: `${task.title} is ${displayStatus(task).toLowerCase()} for ${task.assigned_employee || task.team || "the team"}.`,
      time: task.updated_at || task.created_at || task.deadline,
    })),
    ...notifications.slice(0, 5).map((item) => ({
      id: `notification-${item.id}`,
      title: item.title || "Team activity",
      detail: item.message || "A team update was posted.",
      time: item.created_at,
    })),
  ].filter((item) => item.time).sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 7);

  const deadlineAlerts = [...delayedTasks, ...dueTodayTasks, ...dueThisWeekTasks]
    .filter((task, index, list) => list.findIndex((item) => item.id === task.id) === index)
    .sort((a, b) => daysUntil(a.deadline) - daysUntil(b.deadline))
    .slice(0, 6);

  const kpis = [
    { label: "Teams Managed", value: teams.length, helper: "active workspaces", icon: "TM", tone: "blue" },
    { label: "Active Tasks", value: activeTasks.length, helper: `${dueThisWeekTasks.length} due this week`, icon: "TK", tone: "cyan" },
    { label: "Pending Reviews", value: pendingReviews.length, helper: "waiting for approval", icon: "RV", tone: "purple" },
    { label: "Delayed Tasks", value: delayedTasks.length, helper: "need recovery", icon: "DL", tone: "orange" },
    { label: "Team Members", value: teamMembers, helper: "across your teams", icon: "MB", tone: "green" },
    { label: "Tasks Due Today", value: dueTodayTasks.length, helper: "deadline focus", icon: "TD", tone: "red" },
  ];

  const statusWidgets = [
    { title: "Pending Reviews", value: pendingReviews.length, empty: "No pending reviews.", items: pendingReviews.slice(0, 3).map((task) => task.title) },
    { title: "Delayed Tasks", value: delayedTasks.length, empty: "No delayed tasks.", items: delayedTasks.slice(0, 3).map((task) => task.title) },
    { title: "Team Alerts", value: delayedTasks.length + dueTodayTasks.length, empty: "No active team alerts.", items: deadlineAlerts.slice(0, 3).map((task) => `${task.title} · ${dueLabel(task.deadline)}`) },
    { title: "Unread Messages", value: unreadMessages, empty: "No unread messages.", items: notifications.filter((item) => !item.read_at).slice(0, 3).map((item) => item.title || item.message) },
  ];

  return (
    <div className="manager-ops-dashboard">
      <section className="manager-kpi-row">
        {kpis.map((item) => (
          <article className={`manager-ops-kpi ${item.tone}`} key={item.label}>
            <span>{item.icon}</span>
            <strong>{item.value}</strong>
            <p>{item.label}</p>
            <small>{item.helper}</small>
          </article>
        ))}
      </section>

      <section className="manager-work-area">
        <div className="manager-main-column">
          <section className="manager-ops-panel">
            <div className="manager-section-head">
              <div>
                <h3>Priority Team Tasks</h3>
                <p>High-impact work ordered by urgency and priority.</p>
              </div>
              <span>{priorityTasks.length} tasks</span>
            </div>
            <div className="priority-task-cards">
              {priorityTasks.map((task) => (
                <article className="manager-priority-card" key={task.id}>
                  <div className="priority-card-head">
                    <div>
                      <strong>{task.title}</strong>
                      <small>Assigned to {task.assigned_employee || task.team || "Unassigned"}</small>
                    </div>
                    <Badge>{task.priority || "Normal"}</Badge>
                  </div>
                  <div className="priority-card-meta">
                    <span>Due: {dueLabel(task.deadline)}</span>
                    <Badge>{displayStatus(task)}</Badge>
                  </div>
                  <div className="priority-progress">
                    <div className="progress-track-sm"><span style={{ width: `${task.latest_progress || 0}%` }} /></div>
                    <b>{task.latest_progress || 0}%</b>
                  </div>
                </article>
              ))}
              {!priorityTasks.length && <p className="muted empty-line">No active priority tasks.</p>}
            </div>
          </section>

          <section className="manager-ops-panel">
            <div className="manager-section-head">
              <div>
                <h3>Team Overview</h3>
                <p>Workload, delivery progress, and health by team.</p>
              </div>
            </div>
            <div className="manager-team-grid">
              {teamOverview.map((team) => (
                <article className="manager-team-card" key={team.id}>
                  <div className="priority-card-head">
                    <div>
                      <strong>{team.name}</strong>
                      <small>Leader: {team.lead}</small>
                    </div>
                    <Badge>{team.status}</Badge>
                  </div>
                  <div className="team-mini-stats">
                    <span><b>{team.members}</b> members</span>
                    <span><b>{team.active}</b> active tasks</span>
                    <span><b>{team.delayed}</b> delayed</span>
                  </div>
                  <div className="priority-progress">
                    <div className="progress-track-sm"><span style={{ width: `${team.completion}%` }} /></div>
                    <b>{team.completion}%</b>
                  </div>
                </article>
              ))}
              {!teamOverview.length && <p className="muted empty-line">No teams assigned yet.</p>}
            </div>
          </section>
        </div>

        <aside className="manager-side-column">
          <section className="manager-ops-panel compact">
            <div className="manager-section-head"><h3>Quick Status</h3></div>
            <div className="quick-status-grid">
              {statusWidgets.map((widget) => (
                <article className="quick-status-card" key={widget.title}>
                  <div><strong>{widget.value}</strong><span>{widget.title}</span></div>
                  {widget.items.length ? widget.items.map((item) => <p key={item}>{item}</p>) : <p>{widget.empty}</p>}
                </article>
              ))}
            </div>
          </section>

          <section className="manager-ops-panel compact">
            <div className="manager-section-head"><h3>Deadline Alerts</h3></div>
            <div className="deadline-alert-list">
              {deadlineAlerts.map((task) => {
                const diff = daysUntil(task.deadline);
                const urgency = diff < 0 ? "Overdue" : diff === 0 ? "Today" : "This Week";
                return (
                  <article className="deadline-alert-card" key={task.id}>
                    <div>
                      <strong>{task.title}</strong>
                      <span>{task.assigned_employee || task.team || "Unassigned"}</span>
                    </div>
                    <em className={diff < 0 ? "danger" : diff === 0 ? "today" : ""}>{urgency}</em>
                  </article>
                );
              })}
              {!deadlineAlerts.length && <p className="muted empty-line">No urgent deadlines.</p>}
            </div>
          </section>
        </aside>
      </section>

      <section className="manager-ops-panel">
        <div className="manager-section-head">
          <div>
            <h3>Recent Activity</h3>
            <p>Latest team task movement and updates.</p>
          </div>
        </div>
        <div className="manager-activity-timeline">
          {recentActivity.map((item) => (
            <article key={item.id}>
              <span>{new Date(item.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            </article>
          ))}
          {!recentActivity.length && <p className="muted empty-line">No recent activity yet.</p>}
        </div>
      </section>
    </div>
  );
}
