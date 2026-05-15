import React, { useEffect, useState } from "react";
import api from "../api";
import Badge from "../components/Badge";

const statusOptions = ["All", "To Do", "In Progress", "Review", "Completed"];
const priorityOptions = ["All", "High", "Medium", "Low"];
const clampProgress = (value) => Math.max(0, Math.min(100, Number(value) || 0));

const displayStatus = (task) => {
  if (task.status === "Completed") return "Completed";
  if ((task.latest_progress || 0) >= 80) return "Review";
  if (task.status === "Pending") return "To Do";
  return "In Progress";
};

export default function MyTasks() {
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState({ status: "All", priority: "All", search: "" });
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState({ status: "In Progress", progress_percentage: 50, comment: "" });
  const [success, setSuccess] = useState("");

  const load = () => api.get("/tasks").then(({ data }) => {
    setTasks(data);
    setSelectedId((current) => current || data.find((task) => task.status !== "Completed")?.id || data[0]?.id || "");
  });
  useEffect(() => { load(); }, []);

  const filtered = tasks.filter((task) => {
    if (filters.status !== "All" && displayStatus(task) !== filters.status) return false;
    if (filters.priority !== "All" && task.priority !== filters.priority) return false;
    if (!filters.search) return true;
    const q = filters.search.toLowerCase();
    return [task.title, task.category, task.description].some((value) => (value || "").toLowerCase().includes(q));
  });
  const selectedTask = tasks.find((task) => String(task.id) === String(selectedId)) || filtered[0] || tasks[0];

  useEffect(() => {
    if (!selectedTask) return;
    setForm({
      status: displayStatus(selectedTask),
      progress_percentage: clampProgress(selectedTask.latest_progress || 0),
      comment: "",
    });
  }, [selectedTask?.id]);

  const submit = async (event) => {
    event.preventDefault();
    const taskId = selectedTask?.id || selectedId;
    if (!taskId) return;
    const progress = form.status === "Completed" ? 100 : clampProgress(form.progress_percentage);
    const { data } = await api.post(`/tasks/${taskId}/update-progress`, {
      task_id: taskId,
      status: form.status,
      progress,
      progress_percentage: progress,
      comment: form.comment,
    });
    setTasks((current) => current.map((task) => (task.id === data.task.id ? data.task : task)));
    setSelectedId(data.task.id);
    setForm({
      status: displayStatus(data.task),
      progress_percentage: clampProgress(data.task.latest_progress || progress),
      comment: "",
    });
    setSuccess("Progress updated successfully.");
    window.setTimeout(() => setSuccess(""), 2800);
  };

  return (
    <div className="page-stack">
      {success && <div className="success-toast"><span>OK</span>{success}</div>}
      <div className="filter-bar">
        <input placeholder="Search assigned tasks..." value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
        <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
          {statusOptions.map((status) => <option key={status}>{status === "All" ? "All Statuses" : status}</option>)}
        </select>
        <select value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>
          {priorityOptions.map((priority) => <option key={priority}>{priority === "All" ? "All Priorities" : priority}</option>)}
        </select>
      </div>

      <div className="task-list employee-task-list">
        <div className="task-list-header">
          <span>Task</span>
          <span>Priority</span>
          <span>Deadline</span>
          <span>Status</span>
          <span>Progress</span>
          <span>Action</span>
        </div>
        {filtered.map((task) => (
          <div className={`task-list-row ${String(selectedTask?.id) === String(task.id) ? "selected" : ""}`} key={task.id}>
            <div className="task-title-cell"><strong>{task.title}</strong><small>{task.description || task.category || "Assigned task"}</small></div>
            <Badge>{task.priority}</Badge>
            <span className="deadline-text task-date-pill">{new Date(task.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
            <Badge>{displayStatus(task)}</Badge>
            <div className="progress-cell task-progress-cell"><div className="progress-track-sm"><span style={{ width: `${task.latest_progress || 0}%` }} /></div><span className="progress-text">{task.latest_progress || 0}%</span></div>
            <button className="ghost-btn task-update-btn" type="button" onClick={() => setSelectedId(task.id)}>Update</button>
          </div>
        ))}
        {!filtered.length && <p className="muted empty-line">No tasks match the current filters.</p>}
      </div>

      {selectedTask && (
        <form className="workspace-panel quick-update employee-task-update-panel" onSubmit={submit}>
          <div className="panel-title">
            <div>
              <h3>{selectedTask.title}</h3>
              <p>{selectedTask.description || selectedTask.category || "Update this assigned task."}</p>
            </div>
            <Badge>{displayStatus(selectedTask)}</Badge>
          </div>
          <div className="selected-task-meta">
            <span>Priority <strong>{selectedTask.priority || "Normal"}</strong></span>
            <span>Deadline <strong>{new Date(selectedTask.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</strong></span>
            <span>Progress <strong>{selectedTask.latest_progress || 0}%</strong></span>
          </div>
          <div className="quick-update-row">
            <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
              {tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
            </select>
            <select value={form.status} onChange={(event) => {
              const status = event.target.value;
              setForm({
                ...form,
                status,
                progress_percentage: status === "Completed" ? 100 : clampProgress(form.progress_percentage),
              });
            }}>
              {statusOptions.filter((status) => status !== "All").map((status) => <option key={status}>{status}</option>)}
            </select>
            <input type="number" min="0" max="100" value={form.progress_percentage} onChange={(event) => setForm({ ...form, progress_percentage: clampProgress(event.target.value) })} />
          </div>
          <textarea className="comment-input" placeholder="Add progress comment for your manager" value={form.comment} onChange={(event) => setForm({ ...form, comment: event.target.value })} />
          <button className="primary-btn">Update Progress</button>
        </form>
      )}
    </div>
  );
}
