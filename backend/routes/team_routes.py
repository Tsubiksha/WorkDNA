from flask import Blueprint, jsonify, request

from extensions import db
from models import Notification, Task, Team, TeamMember, TeamMessage, User
from models.user import normalize_role
from utils.analytics_engine import team_comparison_payload
from utils.decorators import current_user, role_required

teams_bp = Blueprint("teams", __name__, url_prefix="/api/teams")
employee_search_bp = Blueprint("employee_search", __name__, url_prefix="/api/employees")
TEAM_STATUSES = {"Active", "Planning", "On Hold"}


def visible_teams(user):
    role = normalize_role(user.role)
    if role == "admin":
        return Team.query.order_by(Team.name).all()
    if role == "manager":
        team_ids = [team.id for team in Team.query.filter_by(manager_id=user.id).all()]
        member_ids = [member.id for member in user.team_members]
        return Team.query.filter((Team.id.in_(team_ids)) | (Team.manager_id == user.id) | (Team.lead_id.in_(member_ids))).all()
    memberships = TeamMember.query.filter_by(employee_id=user.id).all()
    return [membership.team for membership in memberships]


def parse_ids(values):
    ids = []
    for value in values or []:
        try:
            ids.append(int(value))
        except (TypeError, ValueError):
            continue
    return list(dict.fromkeys(ids))


def manager_scoped_employee_query(manager):
    managed_team_ids = db.session.query(Team.id).filter(Team.manager_id == manager.id)
    managed_team_employee_ids = db.session.query(TeamMember.employee_id).filter(
        TeamMember.team_id.in_(managed_team_ids)
    )
    return User.query.filter(
        db.func.lower(User.role) == "employee",
        db.func.lower(User.status) == "active",
        (User.manager_id == manager.id)
        | (User.department_id == manager.department_id)
        | (User.id.in_(managed_team_employee_ids)),
    )


def manager_can_manage_team(manager, team):
    return normalize_role(manager.role) == "manager" and team.manager_id == manager.id


def validate_member_for_manager(manager, employee_id):
    try:
        employee_id = int(employee_id)
    except (TypeError, ValueError):
        return None, ("Employee is required.", 400)

    employee = User.query.get(employee_id)
    if not employee:
        return None, ("Employee not found.", 404)
    if normalize_role(employee.role) != "employee" or (employee.status or "").lower() != "active":
        return None, ("Only active employees can be added to a team.", 400)

    allowed_ids = {item.id for item in manager_scoped_employee_query(manager).all()}
    if employee.id not in allowed_ids:
        return None, ("Employee is not assigned to your department or manager scope.", 403)
    return employee, None


def validate_team_people(actor, lead_id, employee_ids):
    member_ids = parse_ids(employee_ids)
    if lead_id:
        try:
            lead_id = int(lead_id)
        except (TypeError, ValueError):
            return None, None, ("Team leader is invalid.", 400)
        if lead_id not in member_ids:
            member_ids.insert(0, lead_id)

    people_ids = set(member_ids + ([lead_id] if lead_id else []))
    people = User.query.filter(User.id.in_(people_ids)).all() if people_ids else []
    people_by_id = {person.id: person for person in people}

    if lead_id and lead_id not in people_by_id:
        return None, None, ("Team leader not found.", 404)
    if len(people_by_id) != len(people_ids):
        return None, None, ("One or more selected team members were not found.", 404)
    invalid_people = [
        person for person in people
        if normalize_role(person.role) != "employee" or (person.status or "").lower() != "active"
    ]
    if invalid_people:
        names = ", ".join(person.name for person in invalid_people)
        return None, None, (f"Team leader and members must be active employees: {names}.", 400)

    if normalize_role(actor.role) == "manager":
        print(
            "[team-create] manager_id=%s department_id=%s team_leader_id=%s member_ids=%s"
            % (actor.id, actor.department_id, lead_id, member_ids)
        )
        allowed_ids = {employee.id for employee in manager_scoped_employee_query(actor).all()}
        rejected_people = [person for person in people if person.id not in allowed_ids]
        if rejected_people:
            rejected = [
                {
                    "id": person.id,
                    "name": person.name,
                    "manager_id": person.manager_id,
                    "department_id": person.department_id,
                }
                for person in rejected_people
            ]
            print(f"[team-create] rejected employee ids with reason: {rejected}")
            rejected_names = ", ".join(person.name for person in rejected_people)
            return None, None, (
                f"Some selected employees are not assigned to your department or manager scope: {rejected_names}.",
                403,
            )

    return lead_id, member_ids, None


def sync_team_members(team, member_ids):
    existing_ids = {member.employee_id for member in team.members}
    wanted_ids = set(member_ids)
    for member in list(team.members):
        if member.employee_id not in wanted_ids:
            db.session.delete(member)
    for employee_id in wanted_ids - existing_ids:
        db.session.add(TeamMember(team_id=team.id, employee_id=employee_id))
        db.session.add(Notification(
            user_id=employee_id,
            title="Added to team",
            message=f"You were added to {team.name}.",
            type="team",
        ))


@teams_bp.get("")
@role_required("admin", "manager", "employee")
def list_teams():
    teams = visible_teams(current_user())
    return jsonify([team.to_dict() for team in teams])


@teams_bp.post("")
@role_required("admin", "manager")
def create_team():
    actor = current_user()
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    lead_value = data.get("lead_id") or data.get("team_leader_id")
    member_values = data.get("employee_ids", data.get("member_ids", []))
    if not name:
        return jsonify({"message": "Team name is required."}), 400
    if not lead_value:
        return jsonify({"message": "Team leader is required."}), 400

    lead_id, member_ids, error = validate_team_people(actor, lead_value, member_values)
    if error:
        message, status = error
        return jsonify({"message": message}), status

    status = data.get("status", "Active")
    if status not in TEAM_STATUSES:
        return jsonify({"message": "Invalid team status."}), 400

    team = Team(
        name=name,
        description=data.get("description", ""),
        status=status,
        department_id=data.get("department_id"),
        lead_id=lead_id,
        manager_id=data.get("manager_id") or actor.id,
    )
    db.session.add(team)
    db.session.flush()
    sync_team_members(team, member_ids)
    if team.manager_id:
        db.session.add(Notification(
            user_id=team.manager_id,
            title="Team created",
            message=f"{team.name} is ready for collaboration tracking.",
            type="team",
        ))
    db.session.commit()
    return jsonify(team.to_dict()), 201


@teams_bp.put("/<int:team_id>")
@role_required("admin", "manager")
def update_team(team_id):
    actor = current_user()
    team = Team.query.get_or_404(team_id)
    if normalize_role(actor.role) == "manager" and team.manager_id != actor.id:
        return jsonify({"message": "Access denied."}), 403

    data = request.get_json() or {}
    name = (data.get("name") or team.name).strip()
    if not name:
        return jsonify({"message": "Team name is required."}), 400

    lead_value = data.get("lead_id", data.get("team_leader_id", team.lead_id))
    member_values = data.get("employee_ids", data.get("member_ids", [member.employee_id for member in team.members]))
    lead_id, member_ids, error = validate_team_people(actor, lead_value, member_values)
    if error:
        message, status = error
        return jsonify({"message": message}), status

    status = data.get("status", team.status or "Active")
    if status not in TEAM_STATUSES:
        return jsonify({"message": "Invalid team status."}), 400

    team.name = name
    team.description = data.get("description", team.description)
    team.status = status
    team.department_id = data.get("department_id", team.department_id)
    team.lead_id = lead_id
    sync_team_members(team, member_ids)
    db.session.commit()
    return jsonify(team.to_dict())


@teams_bp.get("/<int:team_id>")
@role_required("admin", "manager", "employee")
def get_team(team_id):
    team = Team.query.get_or_404(team_id)
    if team.id not in [item.id for item in visible_teams(current_user())]:
        return jsonify({"message": "Access denied."}), 403
    payload = team.to_dict()
    payload["performance"] = next((item for item in team_comparison_payload(current_user()) if item["team_id"] == team.id), None)
    payload["messages"] = [message.to_dict() for message in TeamMessage.query.filter_by(team_id=team.id, chat_type="team").order_by(TeamMessage.created_at.asc()).limit(50).all()]
    return jsonify(payload)


@teams_bp.get("/<int:team_id>/messages")
@role_required("admin", "manager", "employee")
def get_team_messages(team_id):
    team = Team.query.get_or_404(team_id)
    if team.id not in [item.id for item in visible_teams(current_user())]:
        return jsonify({"message": "Access denied."}), 403
    messages = TeamMessage.query.filter_by(team_id=team.id, chat_type="team").order_by(TeamMessage.created_at.asc()).limit(80).all()
    return jsonify([message.to_dict() for message in messages])


@teams_bp.get("/<int:team_id>/members")
@role_required("manager")
def list_team_members(team_id):
    actor = current_user()
    team = Team.query.get_or_404(team_id)
    if not manager_can_manage_team(actor, team):
        return jsonify({"message": "Only the team manager can manage members."}), 403
    return jsonify({
        "team": team.to_dict(),
        "members": [member.to_dict() for member in team.members],
    })


@teams_bp.post("/<int:team_id>/members")
@role_required("manager")
def add_member(team_id):
    actor = current_user()
    team = Team.query.get_or_404(team_id)
    if not manager_can_manage_team(actor, team):
        return jsonify({"message": "Only the team manager can manage members."}), 403

    data = request.get_json() or {}
    employee, error = validate_member_for_manager(actor, data.get("employee_id") or data.get("user_id"))
    if error:
        message, status = error
        return jsonify({"message": message}), status

    existing = TeamMember.query.filter_by(team_id=team.id, employee_id=employee.id).first()
    if existing:
        return jsonify({"message": "Employee already in this team."}), 409

    member = TeamMember(team_id=team.id, employee_id=employee.id)
    db.session.add(member)
    db.session.add(Notification(user_id=employee.id, title="Added to team", message=f"You joined {team.name}.", type="team"))
    db.session.commit()
    return jsonify({"team": team.to_dict(), "member": member.to_dict()}), 201


@teams_bp.delete("/<int:team_id>/members/<int:user_id>")
@role_required("manager")
def remove_member(team_id, user_id):
    actor = current_user()
    team = Team.query.get_or_404(team_id)
    if not manager_can_manage_team(actor, team):
        return jsonify({"message": "Only the team manager can manage members."}), 403
    if team.lead_id == user_id:
        return jsonify({"message": "Team leader cannot be removed here."}), 400

    member = TeamMember.query.filter_by(team_id=team.id, employee_id=user_id).first()
    if not member:
        return jsonify({"message": "Team member not found."}), 404
    db.session.delete(member)
    db.session.commit()
    return jsonify({"team": team.to_dict(), "removed_user_id": user_id})


@teams_bp.get("/comparison")
@role_required("admin", "manager")
def team_comparison():
    return jsonify(team_comparison_payload(current_user()))


@employee_search_bp.get("/search")
@role_required("admin", "manager")
def search_employees():
    query = (request.args.get("q") or "").strip().lower()
    team_id = request.args.get("team_id")
    actor = current_user()
    if normalize_role(actor.role) == "manager":
        base = manager_scoped_employee_query(actor)
        if team_id:
            team = Team.query.get(team_id)
            if not team or team.manager_id != actor.id:
                return jsonify({"message": "Only the team manager can search members for this team."}), 403
    else:
        base = User.query.filter(
            db.func.lower(User.role) == "employee",
            db.func.lower(User.status) == "active",
        )
    if team_id:
        existing_member_ids = [
            member.employee_id
            for member in TeamMember.query.filter_by(team_id=team_id).all()
        ]
        if existing_member_ids:
            base = base.filter(~User.id.in_(existing_member_ids))
    if query:
        base = base.filter((User.name.ilike(f"%{query}%")) | (User.email.ilike(f"%{query}%")))

    rows = []
    for employee in base.all():
        tasks = Task.query.filter_by(assigned_to=employee.id).all()
        active_count = len([task for task in tasks if task.status not in ["Completed", "Draft"]])
        completed = len([task for task in tasks if task.status == "Completed"])
        completion_rate = round((completed / len(tasks) * 100), 1) if tasks else None
        payload = employee.to_dict(include_private=True)
        payload["role"] = "employee"
        payload["status"] = "active"
        payload["active_task_count"] = active_count
        payload["completion_rate"] = completion_rate
        rows.append(payload)

    rows.sort(key=lambda item: (
        -(item["completion_rate"] if item["completion_rate"] is not None else -1),
        item["active_task_count"],
        item["name"].lower(),
    ))
    return jsonify(rows)
