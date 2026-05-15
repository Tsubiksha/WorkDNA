import React, { useEffect, useState } from "react";
import api from "../api";
import PasswordField from "./PasswordField";

const emptyForm = {
  name: "",
  email: "",
  current_password: "",
  new_password: "",
  confirm_password: "",
};

export default function ProfileModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setLoading(true);
    setToast(null);
    api.get("/profile")
      .then(({ data }) => {
        if (!active) return;
        setProfile(data);
        setForm({
          ...emptyForm,
          name: data.name || "",
          email: data.email || "",
        });
      })
      .catch((err) => {
        if (active) setToast({ type: "error", message: err.response?.data?.message || "Unable to load profile." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!open) return null;

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const { data } = await api.put("/profile", form);
      setToast({ type: "success", message: "Profile updated successfully." });
      onSaved(data.user);
      window.setTimeout(onClose, 650);
    } catch (err) {
      setToast({ type: "error", message: err.response?.data?.message || "Unable to update profile." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      {toast && (
        <div className={toast.type === "error" ? "error-toast" : "success-toast"} role="status" aria-live="polite">
          <span>{toast.type === "error" ? "!" : "OK"}</span>
          {toast.message}
        </div>
      )}
      <form className="modal-card profile-modal" onMouseDown={(event) => event.stopPropagation()} onSubmit={saveProfile}>
        <div>
          <h3>Update Profile</h3>
          <p>Keep your account details current.</p>
        </div>

        {loading ? (
          <p className="muted">Loading profile...</p>
        ) : (
          <>
            <div className="profile-readonly-grid">
              <div>
                <span>Role</span>
                <strong>{profile?.role_label || profile?.role || "User"}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{profile?.department || "Unassigned"}</strong>
              </div>
            </div>

            <label>
              Full Name
              <input value={form.name} onChange={(event) => updateField("name", event.target.value)} required />
            </label>
            <label>
              Email
              <input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} required />
            </label>
            <label>
              Current Password
              <PasswordField value={form.current_password} onChange={(event) => updateField("current_password", event.target.value)} autoComplete="current-password" />
            </label>
            <label>
              New Password
              <PasswordField value={form.new_password} onChange={(event) => updateField("new_password", event.target.value)} autoComplete="new-password" />
            </label>
            <label>
              Confirm New Password
              <PasswordField value={form.confirm_password} onChange={(event) => updateField("confirm_password", event.target.value)} autoComplete="new-password" />
            </label>
          </>
        )}

        <div className="modal-actions">
          <button className="ghost-btn" type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="primary-btn" type="submit" disabled={loading || saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
