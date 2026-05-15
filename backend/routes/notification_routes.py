from flask import Blueprint, jsonify

from extensions import db
from models import Notification, Team
from models.user import normalize_role
from utils.analytics_engine import visible_tasks
from utils.decorators import current_user, role_required

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


def text_matches(notification, terms):
    text = f"{notification.title} {notification.message}".lower()
    return any(term and term.lower() in text for term in terms)


def manager_notification_terms(user):
    tasks = visible_tasks(user)
    teams = Team.query.filter_by(manager_id=user.id).all()
    member_names = {
        member.employee.name
        for team in teams
        for member in team.members
        if member.employee
    }
    member_names.update(member.name for member in user.team_members)
    return {
        "task_titles": {task.title for task in tasks},
        "team_names": {team.name for team in teams},
        "member_names": member_names,
        "department": user.department.name if user.department else None,
    }


def manager_notification_is_relevant(notification, user, terms):
    if notification.user_id != user.id:
        return False

    notification_text = f"{notification.title} {notification.message}".lower()
    blocked_review_terms = [
        "manager review pending",
        "review request",
        "blocker",
        "needs review",
    ]
    if any(term in notification_text for term in blocked_review_terms):
        return False

    notification_type = (notification.type or "info").lower()
    scoped_terms = set()
    scoped_terms.update(terms["task_titles"])
    scoped_terms.update(terms["team_names"])
    scoped_terms.update(terms["member_names"])
    if terms["department"]:
        scoped_terms.add(terms["department"])

    if notification_type in {"task", "deadline"}:
        return text_matches(notification, scoped_terms)

    if notification_type in {"team", "message"}:
        return text_matches(notification, terms["team_names"] | terms["member_names"])

    # Managers should not receive organization-wide or unrelated system notices here.
    return False


def visible_notifications_for(user, unread_only=False):
    query = Notification.query.filter_by(user_id=user.id)
    if unread_only:
        query = query.filter_by(is_read=False)
    notifications = query.order_by(Notification.created_at.desc()).all()

    if normalize_role(user.role) != "manager":
        return notifications

    terms = manager_notification_terms(user)
    return [
        notification
        for notification in notifications
        if manager_notification_is_relevant(notification, user, terms)
    ]


@notifications_bp.get("")
@role_required("admin", "manager", "employee")
def list_notifications():
    user = current_user()
    notifications = visible_notifications_for(user)
    unread_notifications = visible_notifications_for(user, unread_only=True)
    return jsonify({
        "items": [notification.to_dict() for notification in notifications[:20]],
        "unread_count": len(unread_notifications),
    })


def mark_user_notification_read(notification_id):
    user = current_user()
    notification = Notification.query.filter_by(id=notification_id, user_id=user.id).first_or_404()
    notification.is_read = True
    db.session.commit()
    return jsonify(notification.to_dict())


@notifications_bp.put("/<int:notification_id>/read")
@role_required("admin", "manager", "employee")
def mark_read(notification_id):
    return mark_user_notification_read(notification_id)


@notifications_bp.post("/read/<int:notification_id>")
@role_required("admin", "manager", "employee")
def mark_read_legacy(notification_id):
    return mark_user_notification_read(notification_id)
