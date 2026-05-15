from datetime import datetime

from extensions import db


class WorkDNA(db.Model):
    __tablename__ = "work_dna"

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    personality_type = db.Column(db.String(80), nullable=False)
    speed_score = db.Column(db.Integer, default=0)
    consistency_score = db.Column(db.Integer, default=0)
    collaboration_score = db.Column(db.Integer, default=0)
    deadline_score = db.Column(db.Integer, default=0)
    productivity_score = db.Column(db.Integer, default=0)
    stress_score = db.Column(db.Integer, default=0)
    generated_at = db.Column(db.DateTime, default=datetime.utcnow)

    employee = db.relationship("User", back_populates="dna_profiles")

    def to_dict(self):
        return {
            "id": self.id,
            "employee_id": self.employee_id,
            "employee": self.employee.name if self.employee else None,
            "personality_type": self.personality_type,
            "speed_score": self.speed_score,
            "consistency_score": self.consistency_score,
            "collaboration_score": self.collaboration_score,
            "deadline_score": self.deadline_score,
            "productivity_score": self.productivity_score,
            "stress_score": self.stress_score,
            "generated_at": self.generated_at.isoformat(),
        }
