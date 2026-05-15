from datetime import datetime

from extensions import db


class CollaborationLog(db.Model):
    __tablename__ = "collaboration_logs"

    id = db.Column(db.Integer, primary_key=True)
    task_id = db.Column(db.Integer, db.ForeignKey("tasks.id"), nullable=False)
    employee1_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    employee2_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    success_rating = db.Column(db.Integer, default=75)
    completion_speed = db.Column(db.Integer, default=75)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    task = db.relationship("Task")
    employee1 = db.relationship("User", foreign_keys=[employee1_id])
    employee2 = db.relationship("User", foreign_keys=[employee2_id])

    def to_dict(self):
        return {
            "id": self.id,
            "task_id": self.task_id,
            "task": self.task.title if self.task else None,
            "employee1_id": self.employee1_id,
            "employee1": self.employee1.name if self.employee1 else None,
            "employee2_id": self.employee2_id,
            "employee2": self.employee2.name if self.employee2 else None,
            "success_rating": self.success_rating,
            "completion_speed": self.completion_speed,
            "created_at": self.created_at.isoformat(),
        }
