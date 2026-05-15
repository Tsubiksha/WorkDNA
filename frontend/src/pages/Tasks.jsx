import React, { useEffect, useState } from "react";
import api, { getStoredUser } from "../api";
import TaskTable from "../components/TaskTable";

const statuses = ["Draft", "To Do", "In Progress", "Review", "Completed"];
const assignmentTypes = ["Employee", "Team Leader", "Team", "Unassigned Draft"];
const blankTask = {
  title: "",
  description: "",
  priority: "Medium",
  deadline: "",
  status: "To Do",
  assignment_type: "Employee",
  assigned_to: "",
  team_id: "",
  category: "General",
  department_id: "",
};

const initials = (name = "") => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
const dateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");

function PersonSelect({ employees, value, onChange, placeholder = "Search employee..." }) {
  const [query, setQuery] = useState("");
  const selected = employees.find((employee) => String(employee.id) === String(value));
  const results = employees.filter((employee) => employee.name.toLowerCase().includes(query.toLowerCase())).slice(0, 6);

  return (
    <div className="people-picker task-person-picker">
      {selected && (
        <button type="button" className="people-chip" onClick={() => onChange("")}>
          <span>{initials(selected.name)}</span>
          {selected.name}
          <b>x</b>
        </button>
      )}
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={selected ? "Change assignee..." : placeholder} />
      {query && (
        <div className="people-results">
          {results.map((employee) => (
            <button type="button" key={employee.id} onClick={() => { onChange(employee.id); setQuery(""); }}>
              <span>{initials(employee.name)}</span>
              <div>
                <strong>{employee.name}</strong>
                <small>{employee.department || "No department"} {employee.active_task_count != null ? ` / ${employee.active_task_count} active tasks` : ""} {employee.completion_rate != null ? ` / ${employee.completion_rate}% completion` : ""}</small>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskFormFields({ form, setForm, employees, teams, showStatus = true }) {
  const isDraft = form.assignment_type === "Unassigned Draft";
  const needsPerson = ["Employee", "Team Leader"].includes(form.assignment_type);
  return (
    <>
      <div className="team-form-grid">
        <label>Task Title<input placeholder="Build login API" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
        <label>Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label>
        <label>Deadline<input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} required /></label>
        {showStatus && <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} disabled={isDraft}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>}
        <label>Assignment Type<select value={form.assignment_type} onChange={(e) => {
          const assignment_type = e.target.value;
          setForm({ ...form, assignment_type, status: assignment_type === "Unassigned Draft" ? "Draft" : "To Do", assigned_to: "", team_id: "" });
        }}>{assignmentTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
        <label className="span-two">Description<input placeholder="Short task details" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      </div>
      {!isDraft && (
        <div className="assignment-panel">
          {needsPerson && <PersonSelect employees={employees} value={form.assigned_to} onChange={(assigned_to) => setForm({ ...form, assigned_to })} placeholder={form.assignment_type === "Team Leader" ? "Search team leader..." : "Search employee..."} />}
          {form.assignment_type === "Team" && (
            <label>Assign To Team<select value={form.team_id} onChange={(e) => setForm({ ...form, team_id: e.target.value })} required><option value="">Select team</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label>
          )}
        </div>
      )}
    </>
  );
}

export default function Tasks() {
  const user = getStoredUser();
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [teams, setTeams] = useState([]);
  const [form, setForm] = useState(blankTask);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = () => api.get("/tasks").then(({ data }) => setTasks(data));
  const loadEmployees = () => api.get("/employees/search?q=").then(({ data }) => setEmployees(data)).catch(() => setEmployees([]));

  useEffect(() => {
    load();
    loadEmployees();
    api.get("/teams").then(({ data }) => setTeams(data)).catch(() => setTeams([]));
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!error) return undefined;
    const timer = window.setTimeout(() => setError(""), 3000);
    return () => window.clearTimeout(timer);
  }, [error]);

  const payload = (source) => ({
    ...source,
    assigned_to: source.assigned_to || null,
    team_id: source.team_id || null,
    department_id: source.department_id || null,
  });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setToast("");
    try {
      await api.post("/tasks", payload(form));
      setForm(blankTask);
      await load();
      setError("");
      setToast("Task created successfully.");
    } catch (err) {
      setToast("");
      setError(err.response?.data?.message || "Unable to create task.");
    }
  };

  const openEdit = (task) => setEditing({
    ...blankTask,
    ...task,
    deadline: dateInput(task.deadline),
    assigned_to: task.assignment_type === "Unassigned Draft" ? "" : task.assigned_to || "",
    team_id: task.team_id || "",
  });

  const saveEdit = async (event) => {
    event.preventDefault();
    setError("");
    setToast("");
    try {
      await api.put(`/tasks/${editing.id}`, payload(editing));
      setEditing(null);
      await load();
      setError("");
      setToast("Task updated successfully.");
    } catch (err) {
      setToast("");
      setError(err.response?.data?.message || "Unable to update task.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const taskId = deleteTarget.id;
    setError("");
    setToast("");
    try {
      await api.delete(`/tasks/${taskId}`);
      setDeleteTarget(null);
      setTasks((current) => current.filter((task) => task.id !== taskId));
      setError("");
      setToast("Task deleted successfully.");
    } catch (err) {
      setToast("");
      setError(err.response?.data?.message || "Unable to delete task.");
      setDeleteTarget(null);
    }
  };

  return (
    <div className="page-stack">
      {toast && <div className="success-toast"><span>OK</span>{toast}</div>}
      {error && <div className="inline-alert danger">{error}</div>}
      {user?.role === "manager" && (
        <form className="panel team-builder-form" onSubmit={submit}>
          <TaskFormFields form={form} setForm={setForm} employees={employees} teams={teams} showStatus={false} />
          <div className="form-actions"><button className="primary-btn">Create Task</button></div>
        </form>
      )}
      {user?.role === "admin" && <div className="workspace-panel"><p className="muted">Admin task access is read-only. Managers own daily task assignment and workflow operations.</p></div>}
      <TaskTable tasks={tasks} onEdit={user?.role === "manager" ? openEdit : undefined} onDelete={user?.role === "manager" ? setDeleteTarget : undefined} />

      {editing && (
        <div className="modal-backdrop">
          <form className="modal-card task-modal" onSubmit={saveEdit}>
            <h3>Edit Task</h3>
            <TaskFormFields form={editing} setForm={setEditing} employees={employees} teams={teams} />
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="primary-btn">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-backdrop">
          <div className="modal-card compact-modal">
            <h3>Delete Task</h3>
            <p>Are you sure you want to delete this task?</p>
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="danger-btn" onClick={confirmDelete}>Delete Task</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
