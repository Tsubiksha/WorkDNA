from flask import Blueprint, jsonify, request

from extensions import db
from models import Notification, Team, TeamMember, TeamMessage, User
from models.user import normalize_role
from utils.decorators import current_user, role_required

manager_chat_bp = Blueprint("manager_chat", __name__, url_prefix="/api/manager")
chat_bp = Blueprint("chat", __name__, url_prefix="/api/messages")


def user_summary(user):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": normalize_role(user.role),
        "department": user.department.name if user.department else None,
    }


def managed_team_for_leader(manager_id, team_leader_id):
    return Team.query.filter_by(manager_id=manager_id, lead_id=team_leader_id).first()


def can_access_team_chat(user, team):
    role = normalize_role(user.role)
    if role == "admin":
        return False
    if role == "manager":
        return team.manager_id == user.id
    return team.lead_id == user.id or TeamMember.query.filter_by(team_id=team.id, employee_id=user.id).first() is not None


def direct_chat_team(user, team_leader_id):
    role = normalize_role(user.role)
    if role == "manager":
        return managed_team_for_leader(user.id, team_leader_id)
    if role == "employee" and user.id == team_leader_id:
        return Team.query.filter_by(lead_id=user.id).first()
    return None


def create_message(team, sender, chat_type, text, receiver_id=None):
    message = TeamMessage(
        chat_type=chat_type,
        manager_id=team.manager_id,
        team_id=team.id,
        team_leader_id=team.lead_id,
        sender_id=sender.id,
        receiver_id=receiver_id,
        message=text,
    )
    db.session.add(message)
    db.session.flush()
    return message


@manager_chat_bp.get("/team-leaders")
@role_required("manager")
def manager_team_leaders():
    manager = current_user()
    teams = Team.query.filter_by(manager_id=manager.id).order_by(Team.name).all()
    rows = []
    for team in teams:
        if not team.lead:
            continue
        rows.append({
            "team_id": team.id,
            "team_name": team.name,
            "department": team.department.name if team.department else "Cross-functional",
            "leader": user_summary(team.lead),
            "member_count": len(team.members),
            "members": [user_summary(member.employee) for member in team.members if member.employee],
        })
    return jsonify(rows)


@chat_bp.get("/direct/<int:team_leader_id>")
@role_required("manager", "employee")
def get_direct_messages(team_leader_id):
    user = current_user()
    team = direct_chat_team(user, team_leader_id)
    if not team:
        return jsonify({"message": "Access denied."}), 403

    manager_id = team.manager_id
    query = TeamMessage.query.filter_by(
        chat_type="direct",
        manager_id=manager_id,
        team_id=team.id,
        team_leader_id=team.lead_id,
    )
    return jsonify([message.to_dict() for message in query.order_by(TeamMessage.created_at.asc()).limit(120).all()])


@chat_bp.post("/direct/<int:team_leader_id>")
@role_required("manager", "employee")
def send_direct_message(team_leader_id):
    sender = current_user()
    team = direct_chat_team(sender, team_leader_id)
    if not team:
        return jsonify({"message": "Access denied."}), 403

    text = (request.get_json() or {}).get("message", "").strip()
    if not text:
        return jsonify({"message": "Message is required."}), 400

    receiver_id = team.lead_id if sender.id == team.manager_id else team.manager_id
    message = create_message(team, sender, "direct", text, receiver_id=receiver_id)
    if receiver_id:
        db.session.add(Notification(
            user_id=receiver_id,
            title="Direct Message",
            message=f"{sender.name} sent you a direct message.",
            type="message",
        ))
    db.session.commit()
    return jsonify(message.to_dict()), 201


@chat_bp.get("/team/<int:team_id>")
@role_required("manager", "employee")
def get_team_chat_messages(team_id):
    user = current_user()
    team = Team.query.get_or_404(team_id)
    if not can_access_team_chat(user, team):
        return jsonify({"message": "Access denied."}), 403

    messages = TeamMessage.query.filter_by(chat_type="team", team_id=team.id).order_by(TeamMessage.created_at.asc()).limit(120).all()
    return jsonify([message.to_dict() for message in messages])


@chat_bp.post("/team/<int:team_id>")
@role_required("manager", "employee")
def send_team_chat_message(team_id):
    sender = current_user()
    team = Team.query.get_or_404(team_id)
    if not can_access_team_chat(sender, team):
        return jsonify({"message": "Access denied."}), 403

    text = (request.get_json() or {}).get("message", "").strip()
    if not text:
        return jsonify({"message": "Message is required."}), 400

    message = create_message(team, sender, "team", text)
    recipients = {member.employee_id for member in team.members if member.employee_id != sender.id}
    if team.lead_id and team.lead_id != sender.id:
        recipients.add(team.lead_id)
    if team.manager_id and team.manager_id != sender.id:
        recipients.add(team.manager_id)

    for user_id in recipients:
        db.session.add(Notification(
            user_id=user_id,
            title="Team Message",
            message=f"{sender.name} sent a message in {team.name}.",
            type="message",
        ))
    db.session.commit()
    return jsonify(message.to_dict()), 201
