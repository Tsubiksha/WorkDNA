from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from extensions import db
from models import User
from models.user import ROLE_LABELS, normalize_role
from utils.decorators import current_user

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")


def profile_payload(user):
    role = normalize_role(user.role)
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": role,
        "role_label": ROLE_LABELS.get(role, user.role),
        "department": user.department.name if user.department else None,
        "status": (user.status or "").strip().lower(),
    }


@profile_bp.get("")
@jwt_required()
def get_profile():
    user = current_user()
    if not user:
        return jsonify({"message": "User not found."}), 404
    return jsonify(profile_payload(user))


@profile_bp.put("")
@jwt_required()
def update_profile():
    user = current_user()
    if not user:
        return jsonify({"message": "User not found."}), 404

    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""
    confirm_password = data.get("confirm_password") or ""

    if not name:
        return jsonify({"message": "Full name is required."}), 400
    if not email:
        return jsonify({"message": "Email is required."}), 400

    duplicate = User.query.filter(
        db.func.lower(User.email) == email,
        User.id != user.id,
    ).first()
    if duplicate:
        return jsonify({"message": "Email is already used by another user."}), 409

    if new_password or confirm_password:
        if not current_password:
            return jsonify({"message": "Current password is required to change password."}), 400
        if not user.check_password(current_password):
            return jsonify({"message": "Current password is incorrect."}), 400
        if new_password != confirm_password:
            return jsonify({"message": "New password and confirm password must match."}), 400
        if len(new_password) < 6:
            return jsonify({"message": "New password should be at least 6 characters."}), 400
        user.set_password(new_password)

    user.name = name
    user.email = email
    db.session.commit()

    return jsonify({
        "message": "Profile updated successfully.",
        "user": profile_payload(user),
    })
