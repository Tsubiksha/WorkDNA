from datetime import datetime

from werkzeug.security import check_password_hash, generate_password_hash

from extensions import db


ROLE_LABELS = {
    "admin": "Admin",
    "manager": "Manager",
    "employee": "Employee",
}


def normalize_role(role):
    return (role or "employee").strip().lower()


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False, default="employee")
    department_id = db.Column(db.Integer, db.ForeignKey("departments.id"))
    manager_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    skills = db.Column(db.Text, default="")
    status = db.Column(db.String(30), default="Active")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    department = db.relationship("Department", back_populates="users")
    manager = db.relationship("User", remote_side=[id], backref="team_members")
    assigned_tasks = db.relationship("Task", foreign_keys="Task.assigned_to", back_populates="assignee")
    created_tasks = db.relationship("Task", foreign_keys="Task.created_by", back_populates="creator")
    updates = db.relationship("TaskUpdate", back_populates="employee", lazy=True)
    moods = db.relationship("MoodCheckin", back_populates="employee", lazy=True)
    dna_profiles = db.relationship("WorkDNA", back_populates="employee", lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self, include_private=False):
        data = {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": normalize_role(self.role),
            "role_label": ROLE_LABELS.get(normalize_role(self.role), self.role),
            "department_id": self.department_id,
            "department": self.department.name if self.department else None,
            "manager_id": self.manager_id,
            "manager": self.manager.name if self.manager else None,
            "skills": self.skills,
            "status": self.status,
            "created_at": self.created_at.isoformat(),
        }
        if include_private:
            data["team_count"] = len(self.team_members)
        return data
