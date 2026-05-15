import React, { useEffect, useState } from "react";
import api from "../api";
import PasswordField from "../components/PasswordField";
import UserTable from "../components/UserTable";

const adminUserRoles = [
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Employee" },
];

export default function Users() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({ search: "", role: "", department: "" });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "employee", department_id: "", manager_id: "", status: "Active" });
  const managers = users.filter((user) => user.role === "manager");
  const visibleUsers = users.filter((user) => {
    const query = filters.search.toLowerCase();
    const matchesSearch = !query || [user.name, user.email, user.department, user.role].some((value) => (value || "").toLowerCase().includes(query));
    const matchesRole = !filters.role || user.role === filters.role;
    const matchesDepartment = !filters.department || String(user.department_id) === filters.department;
    return matchesSearch && matchesRole && matchesDepartment;
  });

  const load = () => api.get("/users").then(({ data }) => setUsers(data));
  useEffect(() => {
    load();
    api.get("/departments").then(({ data }) => setDepartments(data));
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setToast("");
    setSubmitting(true);
    try {
      await api.post("/users", { ...form, department_id: form.department_id || null, manager_id: form.role === "employee" ? form.manager_id || null : null });
      setForm({ name: "", email: "", password: "", role: "employee", department_id: "", manager_id: "", status: "Active" });
      await load();
      setToast("Done! User created successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create user.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteUser = async () => {
    if (!deleteTarget || deleting) return;
    setError("");
    setToast("");
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      setUsers((current) => current.filter((user) => user.id !== deleteTarget.id));
      setToast("User deleted successfully.");
      setDeleteTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete user.");
    } finally {
      setDeleting(false);
    }
  };

  const openEdit = (user) => {
    setEditTarget({
      ...user,
      department_id: user.department_id || "",
      manager_id: user.manager_id || "",
      status: user.status || "Active",
    });
  };

  const saveEdit = async () => {
    if (!editTarget || savingEdit) return;
    setError("");
    setToast("");
    setSavingEdit(true);
    try {
      const payload = {
        name: editTarget.name,
        email: editTarget.email,
        role: editTarget.role,
        department_id: editTarget.department_id || null,
        manager_id: editTarget.role === "employee" ? editTarget.manager_id || null : null,
        status: editTarget.status,
      };
      const { data } = await api.put(`/users/${editTarget.id}`, payload);
      setUsers((current) => current.map((user) => user.id === data.id ? data : user));
      setToast("User updated successfully.");
      setEditTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update user.");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="page-stack">
      {toast && (
        <div className="success-toast" role="status" aria-live="polite">
          <span>OK</span>
          {toast}
        </div>
      )}
      <form className="panel form-grid four polished-form" onSubmit={submit}>
        <label>Name<input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
        <label>Email<input placeholder="name@company.com" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
        <label>Password<PasswordField placeholder="Temporary password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="new-password" /></label>
        <label>Role<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, manager_id: "" })}>{adminUserRoles.map((role) => <option value={role.value} key={role.value}>{role.label}</option>)}</select></label>
        <label>Department<select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} required><option value="">Select department</option>{departments.map((dept) => <option value={dept.id} key={dept.id}>{dept.name}</option>)}</select></label>
        {form.role === "employee" && <label>Manager<select value={form.manager_id} onChange={(e) => setForm({ ...form, manager_id: e.target.value })}><option value="">Assign later</option>{managers.map((manager) => <option value={manager.id} key={manager.id}>{manager.name}</option>)}</select></label>}
        {form.role === "manager" && <label>Manager<input value="Not Required" disabled /></label>}
        <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option></select></label>
        {error && <div className="error span-two">{error}</div>}
        <button className="primary-btn" disabled={submitting}>{submitting ? "Creating..." : "Create User"}</button>
      </form>
      <div className="panel table-toolbar">
        <input placeholder="Search name, email, role, department..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })}><option value="">All roles</option>{adminUserRoles.map((role) => <option value={role.value} key={role.value}>{role.label}</option>)}</select>
        <select value={filters.department} onChange={(e) => setFilters({ ...filters, department: e.target.value })}><option value="">All departments</option>{departments.map((dept) => <option value={dept.id} key={dept.id}>{dept.name}</option>)}</select>
      </div>
      <UserTable users={visibleUsers} onEdit={openEdit} onDelete={setDeleteTarget} />
      {editTarget && (
        <div className="modal-backdrop">
          <div className="modal-card compact-modal">
            <h3>Edit User</h3>
            <label>Name<input value={editTarget.name} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} /></label>
            <label>Email<input type="email" value={editTarget.email} onChange={(e) => setEditTarget({ ...editTarget, email: e.target.value })} /></label>
            <label>Role<select value={editTarget.role} onChange={(e) => setEditTarget({ ...editTarget, role: e.target.value, manager_id: "" })}>{adminUserRoles.map((role) => <option value={role.value} key={role.value}>{role.label}</option>)}</select></label>
            <label>Department<select value={editTarget.department_id} onChange={(e) => setEditTarget({ ...editTarget, department_id: e.target.value })}><option value="">Select department</option>{departments.map((dept) => <option value={dept.id} key={dept.id}>{dept.name}</option>)}</select></label>
            {editTarget.role === "employee" && <label>Manager<select value={editTarget.manager_id} onChange={(e) => setEditTarget({ ...editTarget, manager_id: e.target.value })}><option value="">Assign later</option>{managers.filter((manager) => manager.id !== editTarget.id).map((manager) => <option value={manager.id} key={manager.id}>{manager.name}</option>)}</select></label>}
            <label>Status<select value={editTarget.status} onChange={(e) => setEditTarget({ ...editTarget, status: e.target.value })}><option>Active</option><option>Inactive</option></select></label>
            <div className="modal-actions">
              <button className="ghost-btn" onClick={() => setEditTarget(null)} disabled={savingEdit}>Cancel</button>
              <button className="primary-btn" onClick={saveEdit} disabled={savingEdit}>{savingEdit ? "Saving..." : "Save Changes"}</button>
            </div>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div className="modal-backdrop">
          <div className="modal-card compact-modal">
            <h3>Delete User</h3>
            <p>Are you sure you want to delete this user account?</p>
            <div className="modal-actions">
              <button className="ghost-btn" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
              <button className="danger-btn" onClick={deleteUser} disabled={deleting}>{deleting ? "Deleting..." : "Delete User"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
