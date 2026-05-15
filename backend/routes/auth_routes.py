from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required

from extensions import db
from models import Department, Notification, User
from models.user import normalize_role

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
def register():
    return jsonify({"message": "Public registration is disabled. Please contact an administrator."}), 403
    data = request.get_json() or {}
    if User.query.filter_by(email=data.get("email")).first():
        return jsonify({"message": "Email is already registered."}), 409

    user = User(
        name=data.get("name", "").strip(),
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
        message="Your profile is ready. Start by checking your dashboard.",
        type="user",
    ))
    db.session.commit()
    return jsonify({"message": "Registered successfully.", "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json() or {}
    user = User.query.filter_by(email=data.get("email", "").strip().lower()).first()
    if not user or not user.check_password(data.get("password", "")):
        return jsonify({"message": "Invalid email or password."}), 401

    token = create_access_token(identity=str(user.id), additional_claims={"role": normalize_role(user.role)})
    return jsonify({"access_token": token, "user": user.to_dict(include_private=True)})


@auth_bp.get("/register-options")
def register_options():
    return jsonify({"message": "Public registration is disabled."}), 403
    managers = User.query.filter_by(role="manager").order_by(User.name).all()
    return jsonify({
        "departments": [department.to_dict() for department in Department.query.order_by(Department.name).all()],
        "managers": [manager.to_dict() for manager in managers],
    })


@auth_bp.get("/me")
@jwt_required()
def me():
    user = User.query.get(int(get_jwt_identity()))
    return jsonify(user.to_dict(include_private=True))
