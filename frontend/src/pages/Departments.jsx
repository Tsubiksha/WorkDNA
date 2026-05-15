import React, { useEffect, useState } from "react";
import api from "../api";

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = () => api.get("/departments").then(({ data }) => setDepartments(data));

  useEffect(() => { load(); }, []);

  const showMessage = (text) => {
    setMessage(text);
    setError("");
  };

  const showError = (text) => {
    setError(text);
    setMessage("");
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      await api.post("/departments", form);
      setForm({ name: "", description: "" });
      await load();
      showMessage("Department created successfully.");
    } catch (err) {
      showError(err.response?.data?.message || "Unable to create department.");
    }
  };

  const openEdit = (department) => {
    setEditing({
      id: department.id,
      name: department.name,
      description: department.description || "",
    });
    setError("");
    setMessage("");
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    try {
      const { id, name, description } = editing;
      await api.put(`/departments/${id}`, { name, description });
      setEditing(null);
      await load();
      showMessage("Department updated successfully.");
    } catch (err) {
      showError(err.response?.data?.message || "Unable to update department.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if ((deleteTarget.employee_count || 0) > 0) {
      setDeleteTarget(null);
      showError("This department has employees assigned. Reassign employees before deleting.");
      return;
    }

    try {
      await api.delete(`/departments/${deleteTarget.id}`);
      setDeleteTarget(null);
      await load();
      showMessage("Department deleted successfully.");
    } catch (err) {
      setDeleteTarget(null);
      showError(err.response?.data?.message || "Unable to delete department.");
    }
  };

  return (
    <div className="page-stack">
      {(message || error) && (
        <div className={`inline-alert ${error ? "danger" : "success"}`}>
          {error || message}
        </div>
      )}

      <form className="panel form-grid three compact-department-form" onSubmit={submit}>
        <input
          placeholder="Department name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <button className="primary-btn">Create Department</button>
      </form>

      <div className="department-card-grid compact">
        {departments.map((dept) => (
          <article className="department-overview-card managed" key={dept.id}>
            <div>
              <h3>{dept.name}</h3>
              <p>{dept.description || "No description added."}</p>
            </div>
            <div className="department-card-meta">
              <span>{dept.employee_count || 0} people</span>
            </div>
            <div className="department-card-actions">
              <button className="small-action-btn" onClick={() => openEdit(dept)}>Edit</button>
              <button className="small-action-btn danger" onClick={() => setDeleteTarget(dept)}>Delete</button>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <div className="modal-backdrop">
          <form className="modal-card compact-modal" onSubmit={saveEdit}>
            <h3>Edit Department</h3>
            <label>
              Department name
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                required
              />
            </label>
            <label>
              Description
              <textarea
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                rows="4"
              />
            </label>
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
            <h3>Delete Department</h3>
            <p>Are you sure you want to delete this department?</p>
            {(deleteTarget.employee_count || 0) > 0 && (
              <div className="inline-alert danger">
                This department has employees assigned. Reassign employees before deleting.
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="ghost-btn" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="danger-btn" onClick={confirmDelete}>Delete Department</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
