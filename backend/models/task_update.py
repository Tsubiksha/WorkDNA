from datetime import datetime

from extensions import db


class TaskUpdate(db.Model):
    __tablename__ = "task_updates"

    id = db.Column(db.Integer, primary_key=True)
    task_id = db.Column(db.Integer, db.ForeignKey("tasks.id"), nullable=False)
    employee_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    progress_percentage = db.Column(db.Integer, default=0)
    comment = db.Column(db.Text, default="")
    blocker = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    task = db.relationship("Task", back_populates="updates")
    employee = db.relationship("User", back_populates="updates")

    def to_dict(self):
        return {
            "id": self.id,
            "task_id": self.task_id,
            "task": self.task.title if self.task else None,
            "employee_id": self.employee_id,
            "employee": self.employee.name if self.employee else None,
            "progress_percentage": self.progress_percentage,
            "comment": self.comment,
            "blocker": self.blocker,
            "created_at": self.created_at.isoformat(),
        }
