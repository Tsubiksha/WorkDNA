from collections import Counter, defaultdict
from datetime import date, timedelta

from models import CollaborationLog, MoodCheckin, OfficePulse, Task, TaskUpdate, Team, User, WorkDNA
from models.user import normalize_role


def _avg(values):
    values = list(values)
    return sum(values) / len(values) if values else 0


def latest_dna_by_employee(employee_id):
    return (
        WorkDNA.query.filter_by(employee_id=employee_id)
        .order_by(WorkDNA.generated_at.desc())
        .first()
    )


def overview_for(user):
    tasks = visible_tasks(user)
    users = visible_users(user)
    status_counts = Counter(task.status for task in tasks)
    role_counts = Counter(normalize_role(member.role) for member in users)
    department_counts = Counter(task.department.name if task.department else "Unassigned" for task in tasks)

    trend = []
    today = date.today()
    for index in range(7):
        day = today - timedelta(days=6 - index)
        day_tasks = [task for task in tasks if task.created_at.date() <= day]
        completed = [task for task in day_tasks if task.completed_at and task.completed_at.date() <= day]
        trend.append({
            "date": day.strftime("%b %d"),
            "productivity": round((len(completed) / len(day_tasks) * 100) if day_tasks else 0, 1),
        })

    stress = []
    for index in range(7):
        day = today - timedelta(days=6 - index)
        moods = MoodCheckin.query.filter_by(checkin_date=day).all()
        if normalize_role(user.role) == "employee":
            moods = [mood for mood in moods if mood.employee_id == user.id]
        elif normalize_role(user.role) == "manager":
            team_ids = [member.id for member in users]
            moods = [mood for mood in moods if mood.employee_id in team_ids]
        stress.append({
            "date": day.strftime("%b %d"),
            "stress": round(_avg(mood.stress_level for mood in moods), 1),
        })

    return {
        "stats": {
            "employees": len([member for member in users if normalize_role(member.role) == "employee"]),
            "tasks": len(tasks),
            "completed": status_counts.get("Completed", 0),
            "delayed": status_counts.get("Delayed", 0),
        },
        "task_status": [{"name": key, "value": value} for key, value in status_counts.items()],
        "department_workload": [{"name": key, "tasks": value} for key, value in department_counts.items()],
        "productivity_trend": trend,
        "stress_trend": stress,
        "role_distribution": [{"name": key, "value": value} for key, value in role_counts.items()],
    }


def visible_users(user):
    role = normalize_role(user.role)
    if role == "admin":
        return User.query.all()
    if role == "manager":
        return User.query.filter((User.manager_id == user.id) | (User.id == user.id)).all()
    return [user]


def visible_tasks(user):
    role = normalize_role(user.role)
    if role == "admin":
        return Task.query.order_by(Task.deadline.asc()).all()
    if role == "manager":
        team_ids = [member.id for member in user.team_members] + [user.id]
        return Task.query.filter((Task.assigned_to.in_(team_ids)) | (Task.created_by == user.id)).all()
    return Task.query.filter_by(assigned_to=user.id).all()


def office_pulse_payload():
    pulse = OfficePulse.query.order_by(OfficePulse.pulse_date.desc()).first()
    return {
        "pulse": pulse.to_dict() if pulse else None,
        "explanation": (
            "WorkDNA AI blends completion velocity, delays, stress, productivity, and workload balance "
            "into one operating health score for the day."
        ),
    }


def work_dna_payload(user):
    members = visible_users(user)
    profiles = [latest_dna_by_employee(member.id) for member in members if normalize_role(member.role) == "employee"]
    return [profile.to_dict() for profile in profiles if profile]


def silent_employee_alerts(user):
    alerts = []
    for member in [member for member in visible_users(user) if normalize_role(member.role) == "employee"]:
        tasks = Task.query.filter_by(assigned_to=member.id).all()
        delayed = len([task for task in tasks if task.status == "Delayed"])
        recent_updates = TaskUpdate.query.filter_by(employee_id=member.id).count()
        stress = _avg(mood.stress_level for mood in member.moods[-5:])
        dna = latest_dna_by_employee(member.id)
        productivity = dna.productivity_score if dna else 65
        score = delayed * 18 + max(0, stress - 6) * 10 + max(0, 4 - recent_updates) * 12 + max(0, 70 - productivity)
        if score >= 35:
            alerts.append({
                "employee_id": member.id,
                "name": member.name,
                "department": member.department.name if member.department else "Unassigned",
                "risk_score": round(min(score, 100), 1),
                "reason": "Low communication, high stress, delayed work, or productivity softness detected.",
            })
    return sorted(alerts, key=lambda item: item["risk_score"], reverse=True)


def team_chemistry_payload(user):
    logs = CollaborationLog.query.all()
    if normalize_role(user.role) == "manager":
        team_ids = {member.id for member in user.team_members}
        logs = [log for log in logs if log.employee1_id in team_ids or log.employee2_id in team_ids]
    grouped = defaultdict(list)
    for log in logs:
        key = tuple(sorted([log.employee1_id, log.employee2_id]))
        grouped[key].append(log)

    rows = []
    for pair, items in grouped.items():
        first, second = items[0].employee1, items[0].employee2
        rows.append({
            "pair": f"{first.name} + {second.name}",
            "collaboration_score": round(_avg(item.success_rating for item in items), 1),
            "successful_task_count": len(items),
            "completion_speed": round(_avg(item.completion_speed for item in items), 1),
        })
    return sorted(rows, key=lambda row: row["collaboration_score"], reverse=True)


def productivity_drift_payload(user):
    rows = []
    for member in [member for member in visible_users(user) if normalize_role(member.role) == "employee"]:
        completed = len([task for task in member.assigned_tasks if task.status == "Completed"])
        delayed = len([task for task in member.assigned_tasks if task.status == "Delayed"])
        updates = len(member.updates)
        current = completed * 18 + updates * 3 - delayed * 16
        previous = 78 + (member.id % 4) * 4
        drift = round(current - previous, 1)
        rows.append({
            "employee_id": member.id,
            "name": member.name,
            "previous_score": previous,
            "current_score": max(0, min(100, current)),
            "drift": drift,
            "status": "Dropping" if drift < -10 else "Stable" if drift < 8 else "Improving",
        })
    return rows


def team_comparison_payload(user):
    role = normalize_role(user.role)
    teams = Team.query.order_by(Team.name).all()
    if role == "manager":
        team_member_ids = {member.id for member in user.team_members}
        teams = [team for team in teams if team.manager_id == user.id or team.lead_id in team_member_ids]
    rows = []
    for team in teams:
        member_ids = [member.employee_id for member in team.members]
        tasks = Task.query.filter(Task.assigned_to.in_(member_ids)).all() if member_ids else []
        total = len(tasks)
        completed = len([task for task in tasks if task.status == "Completed"])
        delayed = len([task for task in tasks if task.status == "Delayed"])
        updates = TaskUpdate.query.filter(TaskUpdate.employee_id.in_(member_ids)).all() if member_ids else []
        avg_progress = _avg(update.progress_percentage for update in updates)
        on_time_completed = len([task for task in tasks if task.completed_at and task.completed_at <= task.deadline])
        on_time_rate = (on_time_completed / completed * 100) if completed else 0
        active_workload = len([task for task in tasks if task.status in ["Pending", "In Progress", "Delayed"]])
        silent_count = len([
            member for member in team.members
            if len(member.employee.updates) < 2 or any(task.status == "Delayed" for task in member.employee.assigned_tasks)
        ])
        productivity = min(100, completed * 16 + avg_progress * 0.45 - delayed * 12 + on_time_rate * 0.25)
        efficiency = max(0, min(100, productivity - active_workload * 3 - silent_count * 8))
        if efficiency >= 80:
            status = "Healthy"
        elif efficiency >= 65:
            status = "Balanced"
        elif efficiency >= 45:
            status = "Overloaded"
        else:
            status = "Critical"
        rows.append({
            "team_id": team.id,
            "team": team.name,
            "department": team.department.name if team.department else "Unassigned",
            "lead": team.lead.name if team.lead else "No lead",
            "member_count": len(member_ids),
            "total_tasks": total,
            "completed_tasks": completed,
            "delayed_tasks": delayed,
            "average_completion": round(avg_progress, 1),
            "productivity_score": round(productivity, 1),
            "active_workload": active_workload,
            "on_time_completion_rate": round(on_time_rate, 1),
            "team_efficiency_score": round(efficiency, 1),
            "silent_employee_count": silent_count,
            "health_status": status,
            "suggested_redistribution": "Move one active task to a lower-load team." if active_workload > len(member_ids) * 2 else "Workload is within a healthy range.",
        })
    return sorted(rows, key=lambda row: row["team_efficiency_score"], reverse=True)
