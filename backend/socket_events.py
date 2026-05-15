from flask_socketio import emit, join_room

from extensions import db, socketio
from models import Notification, Team, TeamMember, TeamMessage, User


def direct_room(manager_id, team_leader_id):
    return f"direct_{manager_id}_{team_leader_id}"


def team_room(team_id):
    return f"team_{team_id}"


def can_access_team(user_id, team):
    if not user_id or not team:
        return False
    return (
        team.manager_id == user_id
        or team.lead_id == user_id
        or TeamMember.query.filter_by(team_id=team.id, employee_id=user_id).first() is not None
    )


def to_int(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def save_notification(user_id, title, message, notification_type="message"):
    if user_id:
        db.session.add(Notification(user_id=user_id, title=title, message=message, type=notification_type))


@socketio.on("connect")
def handle_connect():
    emit("connected", {"status": "connected"})


@socketio.on("join_direct_chat")
def handle_join_direct_chat(data):
    manager_id = to_int(data.get("manager_id"))
    team_leader_id = to_int(data.get("team_leader_id"))
    if not manager_id or not team_leader_id:
        return {"ok": False, "message": "manager_id and team_leader_id are required."}

    team = Team.query.filter_by(manager_id=manager_id, lead_id=team_leader_id).first()
    if not team:
        return {"ok": False, "message": "Direct chat room not found."}

    join_room(direct_room(manager_id, team_leader_id))
    return {"ok": True, "room": direct_room(manager_id, team_leader_id)}


@socketio.on("join_team_chat")
def handle_join_team_chat(data):
    team_id = to_int(data.get("team_id"))
    user_id = to_int(data.get("user_id"))
    if not team_id:
        return {"ok": False, "message": "team_id is required."}

    team = Team.query.get(team_id)
    if user_id and not can_access_team(user_id, team):
        return {"ok": False, "message": "Access denied."}

    join_room(team_room(team_id))
    return {"ok": True, "room": team_room(team_id)}


@socketio.on("send_direct_message")
def handle_send_direct_message(data):
    manager_id = to_int(data.get("manager_id"))
    team_leader_id = to_int(data.get("team_leader_id"))
    sender_id = to_int(data.get("sender_id"))
    message_text = (data.get("message") or "").strip()
    if not manager_id or not team_leader_id or not sender_id or not message_text:
        return {"ok": False, "message": "manager_id, team_leader_id, sender_id, and message are required."}

    team = Team.query.filter_by(manager_id=manager_id, lead_id=team_leader_id).first()
    sender = User.query.get(sender_id)
    if not team or not sender or sender_id not in {team.manager_id, team.lead_id}:
        return {"ok": False, "message": "Access denied."}

    receiver_id = team.lead_id if sender_id == team.manager_id else team.manager_id
    message = TeamMessage(
        chat_type="direct",
        manager_id=team.manager_id,
        team_id=team.id,
        team_leader_id=team.lead_id,
        sender_id=sender.id,
        receiver_id=receiver_id,
        message=message_text,
    )
    db.session.add(message)
    db.session.flush()
    save_notification(receiver_id, "Direct Message", f"{sender.name} sent you a direct message.")
    db.session.commit()

    payload = message.to_dict()
    emit("receive_message", payload, room=direct_room(team.manager_id, team.lead_id))
    return {"ok": True, "message": payload}


@socketio.on("send_team_message")
def handle_send_team_message(data):
    team_id = to_int(data.get("team_id"))
    sender_id = to_int(data.get("sender_id"))
    message_text = (data.get("message") or "").strip()
    if not team_id or not sender_id or not message_text:
        return {"ok": False, "message": "team_id, sender_id, and message are required."}

    team = Team.query.get(team_id)
    sender = User.query.get(sender_id)
    if not can_access_team(sender_id, team) or not sender:
        return {"ok": False, "message": "Access denied."}

    message = TeamMessage(
        chat_type="team",
        manager_id=team.manager_id,
        team_id=team.id,
        team_leader_id=team.lead_id,
        sender_id=sender.id,
        message=message_text,
    )
    db.session.add(message)
    db.session.flush()

    recipients = {member.employee_id for member in team.members if member.employee_id != sender.id}
    if team.manager_id and team.manager_id != sender.id:
        recipients.add(team.manager_id)
    if team.lead_id and team.lead_id != sender.id:
        recipients.add(team.lead_id)
    for user_id in recipients:
        save_notification(user_id, "Team Message", f"{sender.name} sent a message in {team.name}.")
    db.session.commit()

    payload = message.to_dict()
    emit("receive_message", payload, room=team_room(team.id))
    return {"ok": True, "message": payload}


# Backward-compatible events used by older TeamDetails code paths.
@socketio.on("join_room")
def handle_legacy_join_room(data):
    return handle_join_team_chat(data)


@socketio.on("send_message")
def handle_legacy_send_message(data):
    return handle_send_team_message(data)
