from datetime import datetime

from flask import Blueprint, jsonify, request

from extensions import db
from models import Notification, Task, TaskUpdate, Team, User
from models.user import normalize_role
from utils.analytics_engine import visible_tasks
from utils.decorators import current_user, role_required

tasks_bp = Blueprint("tasks", __name__, url_prefix="/api/tasks")
TASK_STATUSES = {"Draft", "To Do", "In Progress", "Review", "Completed"}
ASSIGNMENT_TYPES = {"Unassigned Draft", "Employee", "Team Leader", "Team"}


def parse_deadline(value):
    if not value:
        return datetime.utcnow()
    return datetime.fromisoformat(value.replace("Z", "+00:00")).replace(tzinfo=None)


def manager_employee_ids(manager):
    query = User.query.filter_by(role="employee", status="Active")
    return {
        user.id
        for user in query.filter(
            (User.manager_id == manager.id)
            | (User.department_id == manager.department_id)
        ).all()
    }


def manager_can_manage_task(manager, task):
    if task.created_by == manager.id:
        return True
    if task.assigned_to in manager_employee_ids(manager):
        return True
    if task.team_id:
        team = Team.query.get(task.team_id)
        return bool(team and team.manager_id == manager.id)
    return False


def resolve_assignment(actor, data, existing=None):
    assignment_type = data.get("assignment_type", existing.assignment_type if existing else "Employee")
    status = data.get("status", existing.status if existing else "To Do")
    team_id = data.get("team_id", existing.team_id if existing else None)
    assigned_to = data.get("assigned_to", existing.assigned_to if existing else None)

    if assignment_type not in ASSIGNMENT_TYPES:
        return None, None, None, None, ("Invalid assignment type.", 400)
    if status not in TASK_STATUSES:
        return None, None, None, None, ("Invalid task status.", 400)

    allowed_ids = manager_employee_ids(actor)
    if assignment_type == "Unassigned Draft":
        return actor.id, assignment_type, None, "Draft", None

    if status == "Draft":
        status = "To Do"

    if assignment_type in ["Employee", "Team Leader"]:
        try:
            assigned_to = int(assigned_to)
        except (TypeError, ValueError):
            return None, None, None, None, ("Assign To is required for active tasks.", 400)
        employee = User.query.get(assigned_to)
        if not employee or normalize_role(employee.role) != "employee" or employee.status != "Active":
            return None, None, None, None, ("Selected employee was not found.", 404)
        if assigned_to not in allowed_ids:
            return None, None, None, None, ("Selected employee is outside your team scope.", 403)
        return assigned_to, assignment_type, None, status, None

    try:
        team_id = int(team_id)
    except (TypeError, ValueError):
        return None, None, None, None, ("Team is required for team assignment.", 400)
    team = Team.query.get(team_id)
    if not team or team.manager_id != actor.id:
        return None, None, None, None, ("Selected team was not found.", 404)
    team_member_ids = [member.employee_id for member in team.members]
    target = team.lead_id or (team_member_ids[0] if team_member_ids else None)
    if not target:
        return None, None, None, None, ("Selected team has no leader or members.", 400)
    return target, assignment_type, team.id, status, None


@tasks_bp.get("")
@role_required("Admin", "Manager", "Employee")
def list_tasks():
    return jsonify([task.to_dict() for task in visible_tasks(current_user())])


@tasks_bp.get("/my")
@role_required("Employee")
def my_tasks_alias():
    return jsonify([task.to_dict() for task in visible_tasks(current_user())])


@tasks_bp.post("")
@role_required("Manager")
def create_task():
    actor = current_user()
    data = request.get_json() or {}
    assigned_to, assignment_type, team_id, status, error = resolve_assignment(actor, data)
    if error:
        message, code = error
        return jsonify({"message": message}), code
    task = Task(
        title=data.get("title"),
        description=data.get("description", ""),
        priority=data.get("priority", "Medium"),
        status=status,
        assignment_type=assignment_type,
        team_id=team_id,
        category=data.get("category", "General"),
        deadline=parse_deadline(data.get("deadline")),
        assigned_to=assigned_to,
        created_by=actor.id,
        department_id=data.get("department_id"),
    )
    db.session.add(task)
    db.session.flush()
    if assignment_type != "Unassigned Draft":
        db.session.add(Notification(
            user_id=task.assigned_to,
            title="New task assigned",
            message=f"{task.title} is now assigned to you.",
            type="task",
        ))
    db.session.commit()
    return jsonify(task.to_dict()), 201


@tasks_bp.get("/<int:task_id>")
@role_required("Admin", "Manager", "Employee")
def get_task(task_id):
    task = Task.query.get_or_404(task_id)
    if task.id not in [item.id for item in visible_tasks(current_user())]:
        return jsonify({"message": "Access denied."}), 403
    return jsonify({**task.to_dict(), "updates": [update.to_dict() for update in task.updates]})


@tasks_bp.put("/<int:task_id>")
@role_required("Manager")
def update_task(task_id):
    actor = current_user()
    task = Task.query.get_or_404(task_id)
    if not manager_can_manage_task(actor, task):
        return jsonify({"message": "Only managers responsible for this task can edit it."}), 403
    data = request.get_json() or {}
    assigned_to, assignment_type, team_id, status, error = resolve_assignment(actor, data, task)
    if error:
        message, code = error
        return jsonify({"message": message}), code
    for field in ["title", "description", "priority", "category", "department_id"]:
        if field in data:
            setattr(task, field, data[field])
    task.status = status
    task.assignment_type = assignment_type
    task.assigned_to = assigned_to
    task.team_id = team_id
    if data.get("deadline"):
        task.deadline = parse_deadline(data["deadline"])
    if task.status == "Completed" and not task.completed_at:
        task.completed_at = datetime.utcnow()
    if task.status in ["Completed", "Review"] and task.assignment_type != "Unassigned Draft":
        db.session.add(Notification(
            user_id=task.assigned_to,
            title=f"Task {task.status.lower()}",
            message=f"{task.title} is marked {task.status}.",
            type="task",
        ))
    db.session.commit()
    return jsonify(task.to_dict())


@tasks_bp.delete("/<int:task_id>")
@role_required("Manager")
def delete_task(task_id):
    actor = current_user()
    task = Task.query.get_or_404(task_id)
    if not manager_can_manage_task(actor, task):
        return jsonify({"message": "Only managers responsible for this task can delete it."}), 403
    db.session.delete(task)
    db.session.commit()
    return jsonify({"message": "Task deleted."})


@tasks_bp.post("/<int:task_id>/update-progress")
@role_required("Admin", "Manager", "Employee")
def update_progress(task_id):
    actor = current_user()
    task = Task.query.get_or_404(task_id)
    if normalize_role(actor.role) == "employee" and task.assigned_to != actor.id:
        return jsonify({"message": "Employees can update only assigned tasks."}), 403
    data = request.get_json() or {}
    status = data.get("status") or task.status or "In Progress"
    if status not in TASK_STATUSES:
        return jsonify({"message": "Invalid task status."}), 400

    raw_progress = data.get("progress", data.get("progress_percentage"))
    if raw_progress is None:
        raw_progress = task.updates[-1].progress_percentage if task.updates else 0
    try:
        progress = int(raw_progress)
    except (TypeError, ValueError):
        return jsonify({"message": "Progress must be a number between 0 and 100."}), 400
    if progress < 0 or progress > 100:
        return jsonify({"message": "Progress must be between 0 and 100."}), 400

    if status == "Completed":
        progress = 100

    update = TaskUpdate(
        task_id=task.id,
        employee_id=task.assigned_to,
        progress_percentage=progress,
        comment=data.get("comment", ""),
        blocker=bool(data.get("blocker", False)),
    )
    task.status = status
    if task.status == "Completed":
        task.completed_at = datetime.utcnow()
        db.session.add(Notification(
            user_id=task.created_by,
            title="Task completed",
            message=f"{task.title} reached 100% progress.",
            type="task",
        ))
    else:
        task.completed_at = None
    if update.blocker:
        db.session.add(Notification(
            user_id=task.created_by,
            title="Task marked blocked",
            message=f"{task.title} was marked blocked by {actor.name}.",
            type="task",
        ))
    db.session.add(update)
    db.session.commit()
    return jsonify({"task": task.to_dict(), "update": update.to_dict()}), 201
