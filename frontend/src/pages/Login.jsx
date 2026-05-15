import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { saveSession } from "../api";
import PasswordField from "../components/PasswordField";
import { dashboardPath } from "../roleUtils";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "admin@workdna.ai", password: "admin123" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.post("/auth/login", form);
      saveSession(data.access_token, data.user);
      navigate(dashboardPath(data.user.role));
    } catch (err) {
      setError(err.response?.data?.message || "Login failed.");
    }
  };

  return (
    <div className="auth-split">
      <section className="auth-brand">
        <div className="brand-orbit">WD</div>
        <p className="eyebrow">Workforce Management</p>
        <h1>Workspace OS</h1>
        <p>Professional Workforce & Task Management Platform</p>
        <div className="highlight-list">
          <span>Role-Based Permissions</span>
          <span>Task & Sprint Tracking</span>
          <span>Real-time Organization Analytics</span>
        </div>
      </section>
      <section className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h2>Sign in to your workspace</h2>
        <form onSubmit={submit} className="form-grid">
          <label>Email<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" /></label>
          <label>Password<PasswordField value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" autoComplete="current-password" /></label>
          {error && <div className="error">{error}</div>}
          <button className="primary-btn">Login</button>
        </form>
        <div className="demo-logins">
          <span>Admin: admin@workdna.ai / admin123</span>
          <span>Manager: manager@workdna.ai / manager123</span>
          <span>Employee: nisha@workdna.ai / employee123</span>
        </div>
      </section>
    </div>
  );
}
