import React from "react";
import { useLocation } from "react-router-dom";
import { clearSession } from "../api";
import Badge from "./Badge";

const pageMeta = {
  "/admin": {
    title: "Admin Dashboard",
    subtitle: "Manage users, departments, and organization access.",
  },
  "/manager": {
    title: "Manager Dashboard",
    subtitle: "Track your team and assigned work.",
  },
  "/manager/chat": {
    title: "Chat",
    subtitle: "Message your team leaders and review team updates.",
  },
  "/employee": {
    title: "My Dashboard",
    subtitle: "View your assigned work and updates.",
  },
  "/users": {
    title: "Employee Management",
    subtitle: "Create and manage employees and managers.",
  },
  "/departments": {
    title: "Department Management",
    subtitle: "Create, update, and organize company departments.",
  },
  "/task-board": {
    title: "Task Board",
    subtitle: "View your tasks by workflow status.",
  },
  "/my-tasks": {
    title: "My Tasks",
    subtitle: "Track and update your assigned tasks.",
  },
  "/tasks": {
    title: "Task Management",
    subtitle: "Create, assign, and review team tasks.",
  },
  "/notifications": {
    title: "Notifications",
    subtitle: "Review system and organization alerts.",
  },
  "/office-pulse": {
    title: "Office Pulse",
    subtitle: "View organization health and pulse scoring.",
  },
  "/teams/comparison": {
    title: "Team Comparison",
    subtitle: "Compare team workload and completion performance.",
  },
};

const rolePageMeta = {
  manager: {
    "/teams": {
      title: "Team Management",
      subtitle: "Manage team members and team workflow.",
    },
    "/analytics": {
      title: "Team Analytics",
      subtitle: "View team progress and performance.",
    },
  },
  employee: {
    "/teams": {
      title: "Team Workspace",
      subtitle: "Collaborate with your team and view shared work.",
    },
  },
  admin: {
    "/analytics": {
      title: "Analytics",
      subtitle: "View organization-level reports and summaries.",
    },
  },
};

export default function Navbar({ user, onEditProfile }) {
  const location = useLocation();
  const dynamicMeta = location.pathname.startsWith("/teams/") ? {
    title: "Team Workspace",
    subtitle: "Collaborate with your team and view shared work.",
  } : null;
  const meta = rolePageMeta[user?.role]?.[location.pathname] || pageMeta[location.pathname] || dynamicMeta || {
    title: "WorkDNA AI",
    subtitle: "Manage your workspace.",
  };
  const logout = () => {
    clearSession();
    window.location.href = "/login";
  };

  return (
    <header className="topbar">
      <div className="page-heading">
        <h1>{meta.title}</h1>
        <p>{meta.subtitle}</p>
      </div>
      <div className="profile-pill">
        <div className="avatar">{user?.name?.slice(0, 1) || "W"}</div>
        <div>
          <strong>{user?.name}</strong>
          <Badge>{user?.role}</Badge>
        </div>
        {["manager", "employee"].includes(user?.role) && (
          <button className="ghost-btn" type="button" onClick={onEditProfile}>Edit Profile</button>
        )}
        <button className="ghost-btn" onClick={logout}>Logout</button>
      </div>
    </header>
  );
}
