from datetime import date

from extensions import db


class OfficePulse(db.Model):
    __tablename__ = "office_pulse"

    id = db.Column(db.Integer, primary_key=True)
    pulse_date = db.Column(db.Date, default=date.today, unique=True)
    completion_rate = db.Column(db.Float, default=0)
    delay_rate = db.Column(db.Float, default=0)
    stress_score = db.Column(db.Float, default=0)
    productivity_score = db.Column(db.Float, default=0)
    workload_balance = db.Column(db.Float, default=0)
    final_pulse_score = db.Column(db.Float, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "pulse_date": self.pulse_date.isoformat(),
            "completion_rate": round(self.completion_rate, 1),
            "delay_rate": round(self.delay_rate, 1),
            "stress_score": round(self.stress_score, 1),
            "productivity_score": round(self.productivity_score, 1),
            "workload_balance": round(self.workload_balance, 1),
            "final_pulse_score": round(self.final_pulse_score, 1),
        }
