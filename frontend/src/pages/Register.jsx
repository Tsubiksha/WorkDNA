import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import PasswordField from "../components/PasswordField";
import { publicRoleOptions } from "../roleUtils";

export default function Register() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "employee", department_id: "", manager_id: "" });

  useEffect(() => {
    api.get("/auth/register-options").then(({ data }) => {
      setDepartments(data.departments || []);
      setManagers(data.managers || []);
    }).catch(() => {
      setDepartments([]);
      setManagers([]);
    });
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.department_id) {
      setError("Please select a department.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password should be at least 6 characters.");
      return;
    }
    try {
      await api.post("/auth/register", { ...form, department_id: Number(form.department_id), manager_id: form.manager_id || null });
      setMessage("Account created successfully. Redirecting to login...");
      setTimeout(() => navigate("/login"), 900);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please check the form.");
    }
  };

  return (
    <div className="auth-split register">
      <section className="auth-brand">
        <div className="brand-orbit">AI</div>
        <p className="eyebrow">Create Workspace Account</p>
        <h1>Register for Workspace OS</h1>
        <p>Start with a clean role and department foundation.</p>
        <div className="highlight-list">
          <span>Structured role access</span>
          <span>Department-aware analytics</span>
          <span>Real-time sprint tracking</span>
        </div>
      </section>
      <section className="auth-card wide">
        <p className="eyebrow">New account</p>
        <h2>Create Workspace profile</h2>
        <form onSubmit={submit} className="form-grid two">
          <label>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label>Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label>Password<PasswordField required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></label>
          <label>Role<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, manager_id: "" })}>{publicRoleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
          <label>Department<select required value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}><option value="">Select department</option>{departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}</select></label>
          {form.role === "employee" && <label>Manager<select value={form.manager_id} onChange={(e) => setForm({ ...form, manager_id: e.target.value })}><option value="">Assign later</option>{managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.name}</option>)}</select></label>}
          {error && <div className="error span-two">{error}</div>}
          {message && <div className="success span-two">{message}</div>}
          <button className="primary-btn span-two">Register</button>
        </form>
        <Link to="/login" className="text-link">Back to login</Link>
      </section>
    </div>
  );
}
