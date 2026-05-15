from datetime import date

from extensions import db


class MoodCheckin(db.Model):
    __tablename__ = "mood_checkins"

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    mood = db.Column(db.String(30), nullable=False)
    stress_level = db.Column(db.Integer, nullable=False)
    note = db.Column(db.Text, default="")
    checkin_date = db.Column(db.Date, default=date.today)

    employee = db.relationship("User", back_populates="moods")

    def to_dict(self):
        return {
            "id": self.id,
            "employee_id": self.employee_id,
            "employee": self.employee.name if self.employee else None,
            "mood": self.mood,
            "stress_level": self.stress_level,
            "note": self.note,
            "checkin_date": self.checkin_date.isoformat(),
        }
