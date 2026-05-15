from datetime import date

from flask import Blueprint, jsonify, request

from extensions import db
from models import MoodCheckin
from models.user import normalize_role
from utils.analytics_engine import visible_users
from utils.decorators import current_user, role_required

mood_bp = Blueprint("mood", __name__, url_prefix="/api")


@mood_bp.post("/mood-checkin")
@role_required("Admin", "Manager", "Employee")
def create_checkin():
    actor = current_user()
    data = request.get_json() or {}
    checkin = MoodCheckin(
        employee_id=data.get("employee_id") if normalize_role(actor.role) != "employee" else actor.id,
        mood=data.get("mood", "Neutral"),
        stress_level=int(data.get("stress_level", 5)),
        note=data.get("note", ""),
        checkin_date=date.fromisoformat(data["checkin_date"]) if data.get("checkin_date") else date.today(),
    )
    db.session.add(checkin)
    db.session.commit()
    return jsonify(checkin.to_dict()), 201


@mood_bp.get("/mood-checkins")
@role_required("Admin", "Manager", "Employee")
def list_checkins():
    actor = current_user()
    allowed = {member.id for member in visible_users(actor)}
    checkins = MoodCheckin.query.order_by(MoodCheckin.checkin_date.desc()).all()
    return jsonify([checkin.to_dict() for checkin in checkins if checkin.employee_id in allowed])
