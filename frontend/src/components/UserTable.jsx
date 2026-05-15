import React from "react";
import Badge from "./Badge";

export default function UserTable({ users, onDelete, onEdit }) {
  if (!users.length) return <div className="empty-card">No employees match this view yet.</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Department</th>
            <th>Manager</th>
            <th>Status</th>
            {onDelete && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td><strong>{user.name}</strong></td>
              <td>{user.email}</td>
              <td><Badge>{user.role}</Badge></td>
              <td><span className="department-chip">{user.department || "Unassigned"}</span></td>
              <td>{user.manager || "None"}</td>
              <td><Badge>{user.status}</Badge></td>
              {onDelete && (
                <td>
                  {user.role === "admin" ? (
                    <span className="muted-cell">Protected</span>
                  ) : (
                    <div className="table-actions">
                      <button className="small-action-btn" onClick={() => onEdit?.(user)}>Edit</button>
                      <button className="small-action-btn danger" onClick={() => onDelete(user)}>Delete</button>
                    </div>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
