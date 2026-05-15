import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api, { getStoredUser } from "../api";
import TeamCard from "../components/TeamCard";
import Badge from "../components/Badge";

const statusOptions = ["Active", "Planning", "On Hold"];

const initials = (name = "") => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

function PeoplePicker({ label, employees, selectedIds, onChange, onSearch, multiple = false, placeholder, leaderId }) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const selected = employees.filter((employee) => selectedIds.includes(employee.id));
  const results = employees
    .filter((employee) => !selectedIds.includes(employee.id))
    .filter((employee) => employee.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 6);

  const choose = (employee) => {
    onChange(multiple ? [...selectedIds, employee.id] : [employee.id]);
    setQuery("");
  };

  const updateQuery = (value) => {
    setQuery(value);
    onSearch?.(value);
  };

  const remove = (employeeId) => {
    onChange(selectedIds.filter((id) => id !== employeeId));
  };

  return (
    <label className="people-picker-label">
      {label}
      <div className="people-picker">
        <div className="people-chip-row">
          {selected.map((employee) => (
            <button type="button" className="people-chip" key={employee.id} onClick={() => remove(employee.id)}>
              <span>{initials(employee.name)}</span>
              {employee.name}
              {leaderId === employee.id && <em>Leader</em>}
              <b>x</b>
            </button>
          ))}
          <input
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => window.setTimeout(() => setFocused(false), 140)}
            placeholder={selected.length ? "Search more people..." : placeholder}
          />
        </div>
        {(query || focused) && (
          <div className="people-results">
            {results.length > 0 ? results.map((employee) => (
              <button type="button" key={employee.id} onClick={() => choose(employee)}>
                <span>{initials(employee.name)}</span>
                <div>
                  <strong>{employee.name}</strong>
                  <small>{employee.email} / {employee.department || "No department"} / {employee.role} / {employee.status}</small>
                </div>
              </button>
            )) : (
              <div className="people-empty">No active employees found. Create employees from Admin → Employees first.</div>
            )}
          </div>
        )}
      </div>
    </label>
  );
}

export default function Teams() {
  const user = getStoredUser();
  const [teams, setTeams] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");
  const [memberModal, setMemberModal] = useState(null);
  const [modalMembers, setModalMembers] = useState([]);
  const [modalEmployees, setModalEmployees] = useState([]);
  const [modalSearch, setModalSearch] = useState("");
  const [modalEmployeeId, setModalEmployeeId] = useState("");
  const [memberError, setMemberError] = useState("");
  const [success, setSuccess] = useState("");
  const successTimerRef = useRef(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    department_id: "",
    lead_id: "",
    employee_ids: [],
    status: "Active",
  });

  const visibleEmployees = useMemo(() => {
    if (user?.role === "manager") return employees;
    if (!form.department_id) return employees;
    return employees.filter((employee) => String(employee.department_id || "") === String(form.department_id));
  }, [employees, form.department_id, user?.role]);

  const load = () => api.get("/teams").then(({ data }) => setTeams(data));
  const loadEmployees = (query = "") => api.get(`/employees/search?q=${encodeURIComponent(query)}`).then(({ data }) => setEmployees(data)).catch(() => setEmployees([]));
  const loadModalEmployees = (teamId, query = "") => (
    api.get(`/employees/search?q=${encodeURIComponent(query)}&team_id=${teamId}`)
      .then(({ data }) => setModalEmployees(data))
      .catch(() => setModalEmployees([]))
  );

  const showSuccess = (message) => {
    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
    setSuccess(message);
    successTimerRef.current = window.setTimeout(() => setSuccess(""), 2800);
  };

  const replaceTeam = (updatedTeam) => {
    setTeams((current) => current.map((team) => (team.id === updatedTeam.id ? updatedTeam : team)));
    setMemberModal((current) => (current && current.id === updatedTeam.id ? updatedTeam : current));
    setModalMembers(updatedTeam.members || []);
  };

  const openMemberManager = async (team) => {
    setMemberError("");
    setModalSearch("");
    setModalEmployeeId("");
    setMemberModal(team);
    setModalMembers(team.members || []);
    setModalEmployees([]);
    loadModalEmployees(team.id);
    const { data } = await api.get(`/teams/${team.id}/members`);
    setMemberModal(data.team);
    setModalMembers(data.members || []);
    loadModalEmployees(data.team.id);
  };

  useEffect(() => () => {
    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
  }, []);

  useEffect(() => {
    load();
    loadEmployees();
    api.get("/departments").then(({ data }) => setDepartments(data));
  }, []);

  const updateLeader = (ids) => {
    const leadId = ids[0] || "";
    setForm((current) => ({
      ...current,
      lead_id: leadId,
      employee_ids: leadId ? Array.from(new Set([...current.employee_ids, leadId])) : current.employee_ids,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const memberIds = Array.from(new Set([...(form.employee_ids || []), ...(form.lead_id ? [form.lead_id] : [])]));
    try {
      await api.post("/teams", {
        ...form,
        employee_ids: memberIds.map(Number),
        member_ids: memberIds.map(Number),
        department_id: form.department_id || null,
        lead_id: form.lead_id || null,
        team_leader_id: form.lead_id || null,
      });
      setForm({ name: "", description: "", department_id: "", lead_id: "", employee_ids: [], status: "Active" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create team.");
    }
  };

  const modalMemberIds = new Set(modalMembers.map((member) => member.employee_id));
  const modalCandidates = modalEmployees
    .filter((employee) => !modalMemberIds.has(employee.id))
    .filter((employee) => {
      const query = modalSearch.toLowerCase();
      return !query || [employee.name, employee.email, employee.department].some((value) => (value || "").toLowerCase().includes(query));
    })
    .slice(0, 20);

  const addModalMember = async () => {
    if (!memberModal || !modalEmployeeId) return;
    setMemberError("");
    try {
      const { data } = await api.post(`/teams/${memberModal.id}/members`, { employee_id: Number(modalEmployeeId) });
      replaceTeam(data.team);
      setModalEmployeeId("");
      setModalSearch("");
      loadModalEmployees(data.team.id);
      showSuccess("Member added successfully.");
    } catch (err) {
      setMemberError(err.response?.data?.message || "Unable to add member.");
    }
  };

  const removeModalMember = async (member) => {
    if (!memberModal || member.employee_id === memberModal.lead_id) return;
    setMemberError("");
    try {
      const { data } = await api.delete(`/teams/${memberModal.id}/members/${member.employee_id}`);
      replaceTeam(data.team);
      loadModalEmployees(data.team.id, modalSearch);
      showSuccess("Member removed successfully.");
    } catch (err) {
      setMemberError(err.response?.data?.message || "Unable to remove member.");
    }
  };

  return (
    <div className="page-stack">
      {success && <div className="success-toast"><span>OK</span>{success}</div>}
      {user?.role === "employee" && (
        <div className="employee-team-workspace-grid">
          {teams.map((team) => {
            const members = team.members || [];
            const preview = members.slice(0, 4);
            return (
              <Link className="workspace-panel employee-team-card" to={`/teams/${team.id}`} key={team.id}>
                <div className="panel-title">
                  <div>
                    <h3>{team.name}</h3>
                    <p>{team.department || "Cross-functional"}</p>
                  </div>
                  <Badge>{team.status || "Active"}</Badge>
                </div>
                <div className="selected-task-meta">
                  <span>Team Leader <strong>{team.lead || "Open"}</strong></span>
                  <span>Members <strong>{team.member_count || members.length}</strong></span>
                  <span>Shared Tasks <strong>{team.active_tasks || 0}</strong></span>
                </div>
                <div className="member-preview employee-team-preview">
                  {preview.map((member) => <b key={member.id}>{initials(member.employee)}</b>)}
                  {members.length > preview.length && <b>+{members.length - preview.length}</b>}
                  {!members.length && <small>No members yet</small>}
                </div>
                <p className="muted">Open workspace for shared tasks, team details, and chat activity.</p>
              </Link>
            );
          })}
          {!teams.length && <div className="workspace-panel"><p className="muted empty-line">No team workspace assigned yet.</p></div>}
        </div>
      )}

      {user?.role !== "employee" && (
        <form className="panel team-builder-form" onSubmit={submit}>
          <div className="team-form-grid">
            <label>Team Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Backend Platform Team" required /></label>
            <label>Department<select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value, lead_id: "", employee_ids: [] })}><option value="">Select department</option>{departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}</select></label>
            <label>Team Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{statusOptions.map((status) => <option key={status}>{status}</option>)}</select></label>
            <label className="span-two">Team Description<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What this team owns" /></label>
          </div>

          <div className="team-people-grid">
            <PeoplePicker
              label="Team Leader"
              employees={visibleEmployees}
              selectedIds={form.lead_id ? [form.lead_id] : []}
              onChange={updateLeader}
              onSearch={loadEmployees}
              placeholder="Search employee by name..."
            />
            <PeoplePicker
              label="Team Members"
              employees={visibleEmployees}
              selectedIds={form.employee_ids}
              onChange={(employee_ids) => setForm({ ...form, employee_ids })}
              onSearch={loadEmployees}
              multiple
              leaderId={form.lead_id}
              placeholder="Search and add members..."
            />
          </div>

          {error && <div className="error">{error}</div>}
          <div className="form-actions">
            <button className="primary-btn">Create Team</button>
          </div>
        </form>
      )}
      {user?.role !== "employee" && (
        <div className="card-grid">
          {teams.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              onManageMembers={user?.role === "manager" ? openMemberManager : null}
            />
          ))}
        </div>
      )}
      {memberModal && (
        <div className="modal-backdrop" onMouseDown={() => setMemberModal(null)}>
          <div className="modal-card member-manager-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="member-manager-head">
              <div>
                <h3>{memberModal.name}</h3>
                <p>Team Leader: {memberModal.lead || "Open"}</p>
              </div>
              <button className="ghost-btn" type="button" onClick={() => setMemberModal(null)}>Close</button>
            </div>

            <section className="member-manager-section">
              <h4>Current Members</h4>
              <div className="member-manager-list">
                {modalMembers.map((member) => {
                  const isLeader = member.employee_id === memberModal.lead_id;
                  return (
                    <div className="member-manager-row" key={`member-${member.employee_id}`}>
                      <div>
                        <strong>{member.employee}</strong>
                        <small>{member.role || "employee"} / {member.department || "No department"}</small>
                      </div>
                      <button
                        className={`small-action-btn ${isLeader ? "" : "danger"}`}
                        type="button"
                        disabled={isLeader}
                        title={isLeader ? "Team leader cannot be removed here." : "Remove member"}
                        onClick={() => removeModalMember(member)}
                      >
                        {isLeader ? "Leader" : "Remove"}
                      </button>
                    </div>
                  );
                })}
                {!modalMembers.length && <p className="muted empty-line">No members in this team yet.</p>}
              </div>
            </section>

            <section className="member-manager-section">
              <h4>Add Member</h4>
              <input
                value={modalSearch}
                onChange={(event) => {
                  setModalSearch(event.target.value);
                  loadModalEmployees(memberModal.id, event.target.value);
                }}
                placeholder="Search active employees..."
              />
              <div className="member-candidate-list">
                {modalCandidates.map((employee) => (
                  <button
                    className={String(modalEmployeeId) === String(employee.id) ? "selected" : ""}
                    type="button"
                    key={employee.id}
                    onClick={() => setModalEmployeeId(employee.id)}
                  >
                    <strong>{employee.name}</strong>
                    <small>{employee.email} / {employee.department || "No department"}</small>
                  </button>
                ))}
                {!modalCandidates.length && <p className="muted empty-line">No eligible employees found.</p>}
              </div>
              {memberError && <div className="error">{memberError}</div>}
              <div className="modal-actions">
                <button className="primary-btn" type="button" disabled={!modalEmployeeId} onClick={addModalMember}>Add Member</button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
