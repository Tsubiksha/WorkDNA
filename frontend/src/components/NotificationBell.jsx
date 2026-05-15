import React, { useEffect, useState } from "react";
import api from "../api";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = () => {
    api.get("/notifications").then(({ data }) => {
      setItems(data.items || []);
      setUnread(data.unread_count || 0);
    }).catch(() => {
      setItems([]);
      setUnread(0);
    });
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    await api.post(`/notifications/read/${id}`);
    load();
  };

  return (
    <div className="notification-shell">
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Notifications">
        <span>!</span>
        {unread > 0 && <b>{unread}</b>}
      </button>
      {open && (
        <div className="notification-panel">
          <div className="notification-head">
            <strong>Notifications</strong>
            <span>{unread} unread</span>
          </div>
          {items.length === 0 ? (
            <div className="empty-card compact">No notifications yet.</div>
          ) : (
            items.map((item) => (
              <button className={`notification-item ${item.is_read ? "read" : ""}`} key={item.id} onClick={() => markRead(item.id)}>
                <strong>{item.title}</strong>
                <span>{item.message}</span>
                <small>{new Date(item.created_at).toLocaleString()}</small>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
