import React, { useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getStoredUser, updateStoredUser } from "../api";
import Navbar from "./Navbar";
import ProfileModal from "./ProfileModal";
import Sidebar from "./Sidebar";

export default function Layout() {
  const [user, setUser] = useState(getStoredUser());
  const [profileOpen, setProfileOpen] = useState(false);
  if (!user) return <Navigate to="/login" replace />;

  const saveProfileUser = (profile) => {
    const next = updateStoredUser(profile);
    if (next) setUser(next);
  };

  return (
    <div className="app-shell">
      <Sidebar user={user} />
      <main className="main-panel">
        <Navbar user={user} onEditProfile={() => setProfileOpen(true)} />
        <Outlet />
      </main>
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} onSaved={saveProfileUser} />
    </div>
  );
}
