import React from "react";
import { Link } from "react-router-dom";
import Badge from "./Badge";

const initials = (name = "") => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

export default function TeamCard({ team, onManageMembers }) {
  const members = team.members || [];
  const preview = members.slice(0, 3);
  const extraCount = Math.max(0, members.length - preview.length);

  return (
    <div className="team-card modern-team-card">
      <Link className="team-card-link" to={`/teams/${team.id}`}>
        <div className="team-card-head">
          <div>
            <h3>{team.name}</h3>
            <span>{team.department || "Cross-functional"}</span>
          </div>
          <Badge>{team.status || "Active"}</Badge>
        </div>
        <p>{team.description || "Team workspace for shared delivery and collaboration."}</p>
        <div className="team-card-details">
          <span>Team Leader <strong>{team.lead || "Open"}</strong></span>
          <span>Members <strong>{team.member_count || members.length}</strong></span>
          <span>Active Tasks <strong>{team.active_tasks || 0}</strong></span>
        </div>
        <div className="member-preview">
          {preview.map((member) => <b key={member.employee_id || member.id}>{initials(member.employee)}</b>)}
          {extraCount > 0 && <b>+{extraCount}</b>}
          {!members.length && <small>No members yet</small>}
        </div>
      </Link>
      {onManageMembers && (
        <button
          className="small-action-btn team-manage-members-btn"
          type="button"
          onClick={() => onManageMembers(team)}
        >
          Manage Members
        </button>
      )}
    </div>
  );
}
