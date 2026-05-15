from datetime import datetime

from extensions import db


class Team(db.Model):
    __tablename__ = "teams"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(140), nullable=False)
    description = db.Column(db.Text, default="")
    status = db.Column(db.String(30), default="Active")
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"))
    lead_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    manager_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    department = db.relationship("Department")
    lead = db.relationship("User", foreign_keys=[lead_id])
    manager = db.relationship("User", foreign_keys=[manager_id])
    members = db.relationship("TeamMember", back_populates="team", cascade="all, delete-orphan")

    def to_dict(self, include_members=True):
        data = {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "status": self.status or "Active",
            "department_id": self.department_id,
            "department": self.department.name if self.department else None,
            "lead_id": self.lead_id,
            "lead": self.lead.name if self.lead else None,
            "manager_id": self.manager_id,
            "manager": self.manager.name if self.manager else None,
            "created_at": self.created_at.isoformat(),
            "member_count": len(self.members),
            "active_tasks": len([
                task
                for member in self.members
                for task in (member.employee.assigned_tasks if member.employee else [])
                if task.status != "Completed"
            ]),
        }
        if include_members:
            data["members"] = [member.to_dict() for member in self.members]
        return data


class TeamMember(db.Model):
    __tablename__ = "team_members"

    id = db.Column(db.Integer, primary_key=True)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

    team = db.relationship("Team", back_populates="members")
    employee = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "team_id": self.team_id,
            "employee_id": self.employee_id,
            "employee": self.employee.name if self.employee else None,
            "email": self.employee.email if self.employee else None,
            "role": self.employee.role if self.employee else None,
            "department": self.employee.department.name if self.employee and self.employee.department else None,
            "department_id": self.employee.department_id if self.employee else None,
            "joined_at": self.joined_at.isoformat(),
        }
