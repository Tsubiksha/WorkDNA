import React from "react";
import { Link } from "react-router-dom";
import Badge from "./Badge";

export default function TaskTable({ tasks, progressLink = false, onEdit, onDelete }) {
  if (!tasks.length) return <div className="empty-card">No tasks found.</div>;
  const hasActions = progressLink || onEdit || onDelete;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Deadline</th>
            <th>Progress</th>
            {hasActions && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>
                <strong>{task.title}</strong>
                <span className="muted-cell">{task.category}</span>
              </td>
              <td><Badge>{task.priority}</Badge></td>
              <td><Badge>{task.status}</Badge></td>
              <td>{new Date(task.deadline).toLocaleDateString()}</td>
              <td>
                <div className="progress-track"><span style={{ width: `${task.latest_progress || 0}%` }} /></div>
                <span className="muted-cell">{task.latest_progress || 0}%</span>
              </td>
              {hasActions && (
                <td>
                  <div className="table-actions">
                    {progressLink && <Link className="text-link" to={`/my-tasks?task=${task.id}`}>Update</Link>}
                    {onEdit && <button className="small-action-btn" onClick={() => onEdit(task)}>Edit</button>}
                    {onDelete && <button className="small-action-btn danger" onClick={() => onDelete(task)}>Delete</button>}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
