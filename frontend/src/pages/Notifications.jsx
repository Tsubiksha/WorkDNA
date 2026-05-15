import React, { useEffect, useState } from "react";
import api from "../api";

const typeLabels = {
  task: "Task Update",
  review: "Employee Update",
  team: "Team Alert",
  deadline: "Deadline Reminder",
  message: "Message",
  user: "Organization",
  info: "Update",
};

function formatTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = () => {
    api.get("/notifications").then(({ data }) => {
      setItems(data.items || []);
      setUnread(data.unread_count || 0);
      window.dispatchEvent(new CustomEvent("notifications:changed", { detail: data.unread_count || 0 }));
    });
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    setItems((current) => current.map((item) => item.id === id ? { ...item, is_read: true, isRead: true } : item));
    setUnread((current) => Math.max(0, current - 1));
    window.dispatchEvent(new CustomEvent("notifications:changed", { detail: Math.max(0, unread - 1) }));
    await api.put(`/notifications/${id}/read`);
    load();
  };

  return (
    <div className="page-stack">
      <section className="notifications-panel">
        <div className="notifications-summary">
          <strong>{unread} unread</strong>
          <span>Only notifications assigned to your account are shown here.</span>
        </div>
        <div className="notification-list-page modern">
          {items.length === 0 ? (
            <div className="empty-card">No notifications yet.</div>
          ) : items.map((item) => {
            const isRead = item.is_read ?? item.isRead;
            return (
              <article className={`notification-card ${isRead ? "read" : "unread"}`} key={item.id}>
                {!isRead && <span className="unread-dot" />}
                <div className="notification-content">
                  <div className="notification-card-head">
                    <strong>{item.title}</strong>
                    <span>{typeLabels[item.type] || "Update"}</span>
                  </div>
                  <p>{item.message}</p>
                  <small>{typeLabels[item.type] || "Update"} • {formatTime(item.created_at || item.createdAt)}</small>
                </div>
                {!isRead && (
                  <button className="small-action-btn" onClick={() => markRead(item.id)}>
                    Mark as read
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
