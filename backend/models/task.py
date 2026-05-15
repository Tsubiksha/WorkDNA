from datetime import datetime

from extensions import db


class Task(db.Model):
    __tablename__ = "tasks"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text, default="")
    priority = db.Column(db.String(30), default="Medium")
    status = db.Column(db.String(30), default="Pending")
    category = db.Column(db.String(80), default="General")
    deadline = db.Column(db.DateTime, nullable=False)
    assigned_to = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    assignment_type = db.Column(db.String(40), default="Employee")
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"))
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime)

    assignee = db.relationship("User", foreign_keys=[assigned_to], back_populates="assigned_tasks")
    creator = db.relationship("User", foreign_keys=[created_by], back_populates="created_tasks")
    department = db.relationship("Department", back_populates="tasks")
    updates = db.relationship("TaskUpdate", back_populates="task", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "priority": self.priority,
            "status": self.status,
            "category": self.category,
            "deadline": self.deadline.isoformat(),
            "assigned_to": self.assigned_to,
            "assigned_employee": None if self.assignment_type == "Unassigned Draft" else (self.assignee.name if self.assignee else None),
            "assignment_type": self.assignment_type or "Employee",
            "team_id": self.team_id,
            "created_by": self.created_by,
            "creator": self.creator.name if self.creator else None,
            "department_id": self.department_id,
            "department": self.department.name if self.department else None,
            "created_at": self.created_at.isoformat(),
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "latest_progress": self.updates[-1].progress_percentage if self.updates else 0,
        }
