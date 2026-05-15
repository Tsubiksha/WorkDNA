import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import Badge from "../components/Badge";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [teams, setTeams] = useState([]);

  useEffect(() => {
    api.get("/users").then(({ data }) => setUsers(data)).catch(() => setUsers([]));
    api.get("/departments").then(({ data }) => setDepartments(data)).catch(() => setDepartments([]));
    api.get("/teams").then(({ data }) => setTeams(data)).catch(() => setTeams([]));
  }, []);

  const managers = users.filter((user) => user.role === "manager");
  const employees = users.filter((user) => user.role === "employee");
  const inactiveCount = users.filter((user) => user.status === "Inactive").length;

  const departmentRows = useMemo(() => departments.map((department) => {
    const departmentManagers = managers.filter((manager) => manager.department_id === department.id);
    const departmentEmployees = employees.filter((employee) => employee.department_id === department.id);
    return {
      ...department,
      manager: departmentManagers[0]?.name || "Not Assigned",
      employees: departmentEmployees.length,
      status: departmentManagers.length ? "Active" : "Needs Manager",
    };
  }), [departments, employees, managers]);

  const setupAlerts = useMemo(() => {
    const alerts = [];
    departmentRows
      .filter((department) => department.status === "Needs Manager")
      .forEach((department) => alerts.push(`${department.name} department has no manager assigned.`));
    employees
      .filter((employee) => !employee.manager_id)
      .forEach((employee) => alerts.push(`${employee.name} has no manager assigned.`));
    if (inactiveCount) alerts.push(`${inactiveCount} inactive account${inactiveCount > 1 ? "s" : ""} need review.`);
    return alerts.slice(0, 5);
  }, [departmentRows, employees, inactiveCount]);

  const recentActivity = useMemo(() => {
    const rows = [
      ...users.slice(-4).map((user) => ({ label: `${user.role === "manager" ? "Manager" : "Employee"} created`, detail: `${user.name} was added to ${user.department || "the organization"}.`, time: user.created_at || new Date().toISOString() })),
      ...departments.slice(-3).map((department) => ({ label: "Department added", detail: `${department.name} department is available for staffing.`, time: department.created_at || new Date().toISOString() })),
      ...teams.slice(-3).map((team) => ({ label: "Team created", detail: `${team.name} is linked to ${team.department || "a department"}.`, time: team.created_at || new Date().toISOString() })),
      ...teams.filter((team) => team.lead).slice(-3).map((team) => ({ label: "Team leader assigned", detail: `${team.lead} leads ${team.name}.`, time: team.created_at || new Date().toISOString() })),
    ];
    return rows
      .filter((row) => row.time)
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 6);
  }, [users, departments, teams]);

  const activeDepartments = departmentRows.filter(d => d.status === "Active");
  const activeTeams = teams.filter(t => String(t.status).toLowerCase() === "active");
  const departmentsNeedManager = departmentRows.filter((department) => {
    const manager = String(department.manager || "").trim().toLowerCase();
    return !manager || manager === "not assigned";
  }).length;
  
  const deptScore = departments.length ? activeDepartments.length / departments.length : 0;
  const employeeScore = employees.length ? employees.filter(e => e.manager_id).length / employees.length : 0;
  const setupCompletion = Math.round(((deptScore + employeeScore) / 2) * 100) || 0;

  const kpis = [
    {
      label: "Total Employees",
      value: employees.length,
      description: `${employees.length} active employee${employees.length === 1 ? "" : "s"}`,
      icon: "EMP",
      tone: "blue",
    },
    {
      label: "Managers",
      value: managers.length,
      description: "Department-level access owners",
      icon: "MGR",
      tone: "purple",
    },
    {
      label: "Departments",
      value: departments.length,
      description: "Organization units configured",
      icon: "DEP",
      tone: "cyan",
    },
    {
      label: "Departments Need Manager",
      value: departmentsNeedManager,
      description: "Missing department manager",
      icon: "MGR",
      tone: "orange",
    },
    {
      label: "Teams",
      value: teams.length,
      description: "Collaboration groups",
      icon: "GRP",
      tone: "emerald",
    },
  ];

  return (
    <div className="admin-console premium-admin">
      <style>{`
        .admin-overview-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; }
        .org-status-list { display: flex; flex-direction: column; }
        .status-item { display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--border-color, #e2e8f0); }
        .status-item:last-child { border-bottom: none; }
        .status-item span { color: var(--text-secondary, #64748b); font-size: 14px; }
        .status-item strong { color: var(--text-primary, #0f172a); font-size: 15px; font-weight: 600; }
        .org-activity-compact { display: flex; flex-direction: column; }
        .activity-row { display: flex; flex-direction: column; gap: 4px; padding: 14px 0; border-bottom: 1px dashed var(--border-color, #e2e8f0); }
        .activity-row:last-child { border-bottom: none; }
        .activity-header { display: flex; justify-content: space-between; align-items: baseline; }
        .activity-header strong { color: var(--text-primary, #0f172a); font-size: 14px; font-weight: 600; }
        .activity-header small { color: var(--text-secondary, #94a3b8); font-size: 12px; }
        .activity-row span { color: var(--text-secondary, #64748b); font-size: 13.5px; }
      `}</style>

      <section className="admin-kpi-grid" aria-label="Organization overview">
        {kpis.map((item) => (
          <article className={`admin-kpi-card ${item.tone}`} key={item.label}>
            <div className="admin-kpi-icon">{item.icon}</div>
            <div>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <p>{item.description}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="admin-overview-grid">
        <section className="workspace-panel compact-panel premium-panel">
          <div className="panel-title inline">
            <h3>Pending Setup Alerts</h3>
            <Link to="/notifications">View All Alerts</Link>
          </div>
          <div className="admin-alert-stack">
            {setupAlerts.length ? setupAlerts.map((alert) => (
              <div className="admin-alert-card" key={alert}>
                <span>!</span>
                <p>{alert}</p>
                <strong>Setup</strong>
              </div>
            )) : <p className="muted empty-line">No pending setup issues.</p>}
          </div>
        </section>

        <section className="workspace-panel compact-panel premium-panel">
          <div className="panel-title inline">
            <h3>Quick Organization Status</h3>
          </div>
          <div className="org-status-list">
            <div className="status-item">
              <span>Setup Completion</span>
              <strong>{setupCompletion}%</strong>
            </div>
            <div className="status-item">
              <span>Active Departments</span>
              <strong>{activeDepartments.length} / {departments.length}</strong>
            </div>
            <div className="status-item">
              <span>Active Teams</span>
              <strong>{activeTeams.length} / {teams.length}</strong>
            </div>
            <div className="status-item">
              <span>Inactive Accounts</span>
              <strong>{inactiveCount}</strong>
            </div>
          </div>
        </section>
      </div>

      <section className="workspace-panel compact-panel premium-panel">
        <div className="panel-title"><h3>Recent Organization Activity</h3></div>
        <div className="org-activity-compact">
          {recentActivity.map((item, index) => (
            <article key={`${item.label}-${index}`} className="activity-row">
              <div className="activity-header"><strong>{item.label}</strong><small>{new Date(item.time).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}</small></div>
              <span>{item.detail}</span>
            </article>
          ))}
          {!recentActivity.length && <p className="muted empty-line">No recent activity.</p>}
        </div>
      </section>
    </div>
  );
}
