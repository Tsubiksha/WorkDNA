import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import api from "../api";

const links = [
  { to: "/admin", label: "Dashboard", icon: "DA", roles: ["admin"] },
  { to: "/users", label: "Employees", icon: "EM", roles: ["admin"] },
  { to: "/departments", label: "Departments", icon: "DP", roles: ["admin"] },
  { to: "/analytics", label: "Analytics", icon: "AN", roles: ["admin"] },
  { to: "/notifications", label: "Notifications", icon: "NO", roles: ["admin"] },
  { to: "/manager", label: "Dashboard", icon: "DA", roles: ["manager"] },
  { to: "/tasks", label: "Tasks", icon: "TK", roles: ["manager"] },
  { to: "/teams", label: "Team", icon: "TM", roles: ["manager"] },
  { to: "/manager/chat", label: "Chat", icon: "CH", roles: ["manager"] },
  { to: "/notifications", label: "Notifications", icon: "NO", roles: ["manager"] },
  { to: "/employee", label: "Dashboard", icon: "DA", roles: ["employee"] },
  { to: "/my-tasks", label: "My Tasks", icon: "TK", roles: ["employee"] },
  { to: "/task-board", label: "Board View", icon: "BD", roles: ["employee"] },
  { to: "/teams", label: "Team Workspace", icon: "TM", roles: ["employee"] },
  { to: "/notifications", label: "Notifications", icon: "NO", roles: ["employee"] },
];

export default function Sidebar({ user }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let mounted = true;
    const loadUnread = () => {
      api.get("/notifications").then(({ data }) => {
        if (mounted) setUnread(data.unread_count || 0);
      }).catch(() => mounted && setUnread(0));
    };
    const syncUnread = (event) => setUnread(Number(event.detail || 0));
    loadUnread();
    window.addEventListener("notifications:changed", syncUnread);
    return () => {
      mounted = false;
      window.removeEventListener("notifications:changed", syncUnread);
    };
  }, []);

  return (
    <aside className="sidebar">
      <div className="brand-mark">
        <div>WD</div>
        <span>WorkDNA AI</span>
      </div>
      <nav>
        {links
          .filter((link) => link.roles.includes(user?.role))
          .map((link) => (
            <NavLink key={`${link.to}-${link.label}`} to={link.to}>
              <span className="sidebar-link-icon">{link.icon}</span>
              <span className="sidebar-link-label">
                {link.label}
                {link.to === "/notifications" && unread > 0 && ` (${unread})`}
              </span>
              {link.to === "/notifications" && unread > 0 && <span className="sidebar-unread-badge">{unread}</span>}
            </NavLink>
          ))}
      </nav>
    </aside>
  );
}
