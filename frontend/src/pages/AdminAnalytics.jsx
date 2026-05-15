import React, { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../api";

const roleColors = ["#7c3aed", "#2563eb", "#16a34a"];
const taskColors = ["#16a34a", "#2563eb", "#7c3aed", "#ef4444", "#f97316"];
const nonZeroLabel = ({ name, value }) => value > 0 ? `${name}: ${value}` : "";

const daysUntil = (value) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(value);
  due.setHours(0, 0, 0, 0);
  return Math.ceil((due - today) / 86400000);
};

const statusGroup = (status) => {
  if (status === "Completed") return "Completed";
  if (status === "Review") return "Pending Review";
  if (status === "Delayed") return "Overdue";
  if (["In Progress", "To Do", "Pending"].includes(status)) return "In Progress";
  return "Draft";
};

export default function AdminAnalytics() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);

  useEffect(() => {
    api.get("/users").then(({ data }) => setUsers(data)).catch(() => setUsers([]));
    api.get("/departments").then(({ data }) => setDepartments(data)).catch(() => setDepartments([]));
    api.get("/tasks").then(({ data }) => setTasks(data)).catch(() => setTasks([]));
    api.get("/teams").then(({ data }) => setTeams(data)).catch(() => setTeams([]));
  }, []);

  const managers = users.filter((user) => user.role === "manager");
  const employees = users.filter((user) => user.role === "employee");
  const activeAccounts = users.filter((user) => String(user.status).toLowerCase() === "active");
  const inactiveAccounts = users.filter((user) => String(user.status).toLowerCase() !== "active");

  const departmentHealth = departments.map((department) => {
    const departmentManagers = managers.filter((manager) => manager.department_id === department.id);
    const employeeCount = employees.filter((user) => user.department_id === department.id).length;
    return {
      id: department.id,
      name: department.name,
      manager: departmentManagers[0]?.name || "Not assigned",
      employeeCount,
      status: departmentManagers.length ? "Healthy" : "Needs Manager",
    };
  });

  const pendingSetupIssues = departmentHealth.filter((department) => department.status !== "Healthy").length
    + employees.filter((employee) => !employee.manager_id).length
    + teams.filter((team) => !team.lead_id).length;

  const departmentDistribution = departments.map((department) => ({
    name: department.name,
    employees: employees.filter((user) => user.department_id === department.id).length,
  }));

  const managerEmployeeCounts = managers.map((manager) => users.filter((user) => user.manager_id === manager.id).length);
  const managerCapacity = Math.max(1, ...managerEmployeeCounts);
  const managerWorkload = managers.map((manager, index) => {
    const employeeCount = managerEmployeeCounts[index];
    const workload = Math.round((employeeCount / managerCapacity) * 100);
    const initials = (manager.name || "M")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
    const status = employeeCount === 0 ? "Underutilized" : workload >= 85 ? "High Load" : "Healthy";

    return {
      id: manager.id,
      name: manager.name,
      department: manager.department || "Unassigned",
      employees: employeeCount,
      initials,
      workload,
      status,
    };
  });

  const roleDistribution = [
    { name: "Admin", value: users.filter((user) => user.role === "admin").length },
    { name: "Manager", value: managers.length },
    { name: "Employee", value: employees.length },
  ];
  const taskSummary = ["Completed", "In Progress", "Pending Review", "Overdue", "Draft"].map((name) => ({
    name,
    value: tasks.filter((task) => statusGroup(task.status) === name || (name === "Overdue" && task.status !== "Completed" && daysUntil(task.deadline) < 0)).length,
  }));

  const teamActivity = teams.map((team) => {
    const memberIds = (team.members || []).map((member) => member.employee_id);
    const teamTasks = tasks.filter((task) => task.team_id === team.id || memberIds.includes(task.assigned_to));
    return {
      id: team.id,
      name: team.name,
      lead: team.lead || "No leader",
      members: team.member_count || memberIds.length,
      activeTasks: teamTasks.filter((task) => task.status !== "Completed").length,
      overdueTasks: teamTasks.filter((task) => task.status !== "Completed" && daysUntil(task.deadline) < 0).length,
      inactive: String(team.status).toLowerCase() !== "active",
      missingLeader: !team.lead_id,
    };
  });

  const teamOverview = {
    activeTeams: teams.filter((team) => String(team.status).toLowerCase() === "active").length,
    overdueTeams: teamActivity.filter((team) => team.overdueTasks > 0).length,
    inactiveTeams: teamActivity.filter((team) => team.inactive).length,
    withoutLeader: teamActivity.filter((team) => team.missingLeader).length,
  };

  const kpis = [
    { label: "Total Employees", value: employees.length, hint: "active workforce records", tone: "blue" },
    { label: "Total Managers", value: managers.length, hint: "people leaders", tone: "purple" },
    { label: "Departments", value: departments.length, hint: "company units", tone: "cyan" },
    { label: "Teams", value: teams.length, hint: "collaboration groups", tone: "green" },
    { label: "Active Accounts", value: activeAccounts.length, hint: "enabled access", tone: "emerald" },
    { label: "Setup Issues", value: pendingSetupIssues, hint: "need admin action", tone: "orange" },
  ];

  return (
    <div className="admin-analytics-page premium-admin-analytics">
      <section className="analytics-hero-panel premium">
        <div>
          <h2>Analytics</h2>
          <p>Organization-level reports and setup insights.</p>
        </div>
        <span>{departments.length} departments / {users.length} users</span>
      </section>

      <section className="workforce-kpi-strip">
        {kpis.map((item) => (
          <article className={`workforce-kpi ${item.tone}`} key={item.label}>
            <span>{item.label.slice(0, 2)}</span>
            <div>
              <strong>{item.value}</strong>
              <p>{item.label}</p>
              <small>{item.hint}</small>
            </div>
          </article>
        ))}
      </section>

      <div className="admin-analytics-grid top">
        <section className="analytics-insight-card wide-chart">
          <div className="analytics-card-head">
            <div><h3>Department Distribution</h3><p>Employee coverage by department.</p></div>
          </div>
          <ResponsiveContainer width="100%" height={205}>
            <BarChart data={departmentDistribution} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="employees" name="Employees" fill="#2563eb" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="analytics-caption">Use this to spot overstaffed or under-covered departments quickly.</p>
        </section>

        <section className="analytics-insight-card">
          <div className="analytics-card-head">
            <div><h3>User Role Distribution</h3><p>Admin, manager, and employee account mix.</p></div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart margin={{ top: 8, right: 18, bottom: 20, left: 18 }}>
              <Pie
                data={roleDistribution}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="44%"
                innerRadius={42}
                outerRadius={64}
                label={false}
                labelLine={false}
              >
                {roleDistribution.map((_, index) => <Cell key={index} fill={roleColors[index]} />)}
              </Pie>
              <Tooltip />
              <Legend verticalAlign="bottom" align="center" iconSize={9} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </section>
      </div>

      <div className="admin-analytics-grid operations compact-ops workload-only">
        <section className="analytics-insight-card manager-workload-card">
          <div className="analytics-card-head">
            <div><h3>Manager Workload</h3><p>Compact view of managers and employee coverage.</p></div>
          </div>
          <div className="manager-chip-grid">
            {managerWorkload.map((manager) => (
              <article key={manager.id}>
                <div className="manager-avatar">{manager.initials}</div>
                <div className="manager-workload-main">
                  <div className="manager-workload-topline">
                    <strong>{manager.name}</strong>
                    <em className={manager.status === "Healthy" ? "healthy" : manager.status === "High Load" ? "high" : "low"}>
                      {manager.status}
                    </em>
                  </div>
                  <span>{manager.department}</span>
                  <div className="manager-workload-meta">
                    <b>{manager.employees} Employees</b>
                    <small>{manager.workload}%</small>
                  </div>
                  <div className="manager-workload-track" aria-label={`${manager.name} workload ${manager.workload}%`}>
                    <i style={{ width: `${manager.workload}%` }} />
                  </div>
                </div>
              </article>
            ))}
            {!managerWorkload.length && <p className="muted">No managers found.</p>}
          </div>
        </section>
      </div>

      <div className="admin-analytics-grid operations compact-ops">
        <section className="analytics-insight-card">
          <div className="analytics-card-head">
            <div><h3>Organization Task Summary</h3><p>Company-wide task distribution without individual performance details.</p></div>
          </div>
          <ResponsiveContainer width="100%" height={205}>
            <PieChart>
              <Pie data={taskSummary} dataKey="value" nameKey="name" innerRadius={48} outerRadius={74} label={nonZeroLabel}>
                {taskSummary.map((_, index) => <Cell key={index} fill={taskColors[index]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </section>

        <section className="analytics-insight-card">
          <div className="analytics-card-head">
            <div><h3>Team Activity Overview</h3><p>Organization-level team readiness and workload signals.</p></div>
          </div>
          <div className="team-activity-overview compact">
            <span><b>{teamOverview.activeTeams}</b>Active teams</span>
            <span><b>{teamOverview.overdueTeams}</b>Overdue teams</span>
            <span><b>{teamOverview.inactiveTeams}</b>Inactive teams</span>
            <span><b>{teamOverview.withoutLeader}</b>No leader</span>
          </div>
        </section>
      </div>
    </div>
  );
}
