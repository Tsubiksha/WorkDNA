from datetime import datetime

from extensions import db


class TeamMessage(db.Model):
    __tablename__ = "team_messages"

    id = db.Column(db.Integer, primary_key=True)
    chat_type = db.Column(db.String(20), default="team")
    manager_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id"), nullable=False)
    team_leader_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    sender_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    receiver_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    message = db.Column(db.Text, nullable=False)
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    team = db.relationship("Team")
    sender = db.relationship("User", foreign_keys=[sender_id])
    manager = db.relationship("User", foreign_keys=[manager_id])
    team_leader = db.relationship("User", foreign_keys=[team_leader_id])
    receiver = db.relationship("User", foreign_keys=[receiver_id])

    def to_dict(self):
        return {
            "id": self.id,
            "chat_type": self.chat_type or "team",
            "manager_id": self.manager_id,
            "team_id": self.team_id,
            "team": self.team.name if self.team else None,
            "team_leader_id": self.team_leader_id,
            "team_leader": self.team_leader.name if self.team_leader else None,
            "sender_id": self.sender_id,
            "sender": self.sender.name if self.sender else "Unknown",
            "sender_role": self.sender.role if self.sender else None,
            "receiver_id": self.receiver_id,
            "receiver": self.receiver.name if self.receiver else None,
            "message": self.message,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat(),
        }
