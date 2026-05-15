from flask import Blueprint, jsonify, request

from extensions import db
from models import Notification, Task, Team, User
from models.user import normalize_role
from utils.analytics_engine import visible_users
from utils.decorators import current_user, role_required

users_bp = Blueprint("users", __name__, url_prefix="/api/users")


@users_bp.get("")
@role_required("Admin", "Manager")
def list_users():
    actor = current_user()
    return jsonify([user.to_dict(include_private=True) for user in visible_users(actor)])


@users_bp.post("")
@role_required("Admin")
def create_user():
    data = request.get_json() or {}
    if User.query.filter_by(email=data.get("email", "").strip().lower()).first():
        return jsonify({"message": "Email is already in use."}), 409
    user = User(
        name=data.get("name"),
        email=data.get("email", "").strip().lower(),
        role=normalize_role(data.get("role", "employee")),
        department_id=data.get("department_id"),
        manager_id=data.get("manager_id"),
        skills=data.get("skills", ""),
        status=data.get("status", "Active"),
    )
    user.set_password(data.get("password", "password123"))
    db.session.add(user)
    db.session.flush()
    db.session.add(Notification(
        user_id=user.id,
        title="Welcome to WorkDNA AI",
        message="Your workforce profile has been created.",
        type="user",
    ))
    for admin in User.query.filter_by(role="admin").all():
        db.session.add(Notification(
            user_id=admin.id,
            title="New employee created",
            message=f"{user.name} joined as {user.role}.",
            type="user",
        ))
    db.session.commit()
    return jsonify(user.to_dict()), 201


@users_bp.get("/<int:user_id>")
@role_required("Admin", "Manager", "Employee")
def get_user(user_id):
    actor = current_user()
    user = User.query.get_or_404(user_id)
    if normalize_role(actor.role) == "employee" and actor.id != user.id:
        return jsonify({"message": "Access denied."}), 403
    if normalize_role(actor.role) == "manager" and user.id not in [member.id for member in visible_users(actor)]:
        return jsonify({"message": "Access denied."}), 403
    return jsonify(user.to_dict(include_private=True))


@users_bp.put("/<int:user_id>")
@role_required("Admin")
def update_user(user_id):
    user = User.query.get_or_404(user_id)
    data = request.get_json() or {}
    for field in ["name", "department_id", "manager_id", "skills", "status"]:
        if field in data:
            setattr(user, field, data[field])
    if "role" in data:
        user.role = normalize_role(data["role"])
    if data.get("email"):
        user.email = data["email"].strip().lower()
    if data.get("password"):
        user.set_password(data["password"])
    db.session.commit()
    return jsonify(user.to_dict(include_private=True))


@users_bp.delete("/<int:user_id>")
@role_required("Admin")
def delete_user(user_id):
    actor = current_user()
    user = User.query.get_or_404(user_id)
    role = normalize_role(user.role)

    if user.id == actor.id:
        return jsonify({"message": "You cannot delete your own admin account."}), 400
    if role == "admin":
        return jsonify({"message": "Admin accounts cannot be deleted."}), 400

    if role == "manager":
        has_assigned_employees = User.query.filter_by(manager_id=user.id).first() is not None
        has_active_teams = Team.query.filter_by(manager_id=user.id).first() is not None
        has_active_tasks = Task.query.filter(
            (Task.created_by == user.id) | (Task.assigned_to == user.id),
            Task.status.notin_(["Completed", "Draft"]),
        ).first() is not None
        if has_assigned_employees or has_active_teams or has_active_tasks:
            return jsonify({"message": "This manager has assigned employees or active teams. Reassign them before deleting."}), 400

    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": "User deleted."})
