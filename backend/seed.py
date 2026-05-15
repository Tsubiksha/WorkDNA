from datetime import datetime, timedelta
import sys

from flask import Flask

from config import Config
from extensions import db
from models import Department, Notification, Task, TaskUpdate, Team, TeamMember, TeamMessage, User
from models.user import normalize_role


DEPARTMENTS = {
    "Engineering": "Product engineering, platform reliability, and technical delivery.",
    "Human Resources": "People operations, hiring, performance, and employee wellbeing.",
    "Quality Assurance": "Testing strategy, release confidence, and release validation.",
    "Product Management": "Roadmaps, product discovery, planning, and business outcomes.",
    "UI/UX Design": "Experience design, research, prototypes, and interface systems.",
    "Customer Support": "Customer care, issue resolution, and account health signals.",
}


def log(message):
    print(f"[seed] {message}")


def get_or_create_department(name):
    department = Department.query.filter_by(name=name).first()
    if not department:
        department = Department(name=name, description=DEPARTMENTS[name])
        db.session.add(department)
        db.session.flush()
        log(f"created department: {name}")
    elif not department.description:
        department.description = DEPARTMENTS[name]
    return department


def get_or_create_user(email, *, name, password, role, department, manager=None, status="Active"):
    user = User.query.filter_by(email=email).first()
    if not user:
        user = User(email=email)
        db.session.add(user)
        log(f"created user: {email}")
    else:
        log(f"found user: {email}")

    user.name = name
    user.role = normalize_role(role)
    user.department_id = department.id if department else None
    user.manager_id = manager.id if manager else None
    user.status = status
    user.skills = user.skills or ""
    user.set_password(password)
    db.session.flush()
    return user


def get_or_create_team(name, *, description, department, manager, leader, members):
    team = Team.query.filter_by(name=name).first()
    if not team:
        team = Team(name=name)
        db.session.add(team)
        log(f"created team: {name}")
    team.description = description
    team.department_id = department.id if department else None
    team.manager_id = manager.id
    team.lead_id = leader.id
    team.status = "Active"
    db.session.flush()

    member_ids = {member.id for member in members}
    for member_id in member_ids:
        if not TeamMember.query.filter_by(team_id=team.id, employee_id=member_id).first():
            db.session.add(TeamMember(team_id=team.id, employee_id=member_id))
    return team


def get_or_create_task(title, *, description, priority, status, category, deadline, assigned_to, created_by, department, team=None, progress=None):
    task = Task.query.filter_by(title=title).first()
    if not task:
        task = Task(title=title)
        db.session.add(task)
        log(f"created task: {title}")
    task.description = description
    task.priority = priority
    task.status = status
    task.category = category
    task.deadline = deadline
    task.assigned_to = assigned_to.id
    task.assignment_type = "Team" if team else "Employee"
    task.team_id = team.id if team else None
    task.created_by = created_by.id
    task.department_id = department.id if department else None
    task.completed_at = datetime.utcnow() if status == "Completed" else None
    db.session.flush()

    if progress is not None and not TaskUpdate.query.filter_by(task_id=task.id, employee_id=assigned_to.id).first():
        db.session.add(TaskUpdate(
            task_id=task.id,
            employee_id=assigned_to.id,
            progress_percentage=progress,
            comment=f"{title} progress seeded at {progress}%.",
            blocker=False,
        ))
    return task


def ensure_notification(user, title, message, notification_type):
    if not Notification.query.filter_by(user_id=user.id, title=title, message=message).first():
        db.session.add(Notification(user_id=user.id, title=title, message=message, type=notification_type))
        log(f"created notification: {title}")


def ensure_message(*, chat_type, team, manager, leader, sender, text, receiver=None):
    query = TeamMessage.query.filter_by(
        chat_type=chat_type,
        team_id=team.id,
        sender_id=sender.id,
        message=text,
    )
    if not query.first():
        db.session.add(TeamMessage(
            chat_type=chat_type,
            manager_id=manager.id,
            team_id=team.id,
            team_leader_id=leader.id,
            sender_id=sender.id,
            receiver_id=receiver.id if receiver else None,
            message=text,
        ))
        log(f"created {chat_type} message for {team.name}")


def normalize_existing_roles():
    for user in User.query.all():
        user.role = normalize_role(user.role)


def seed_data():
    log("starting SQLite demo seed")
    departments = {name: get_or_create_department(name) for name in DEPARTMENTS}
    normalize_existing_roles()

    admin = get_or_create_user(
        "admin@workdna.ai",
        name="Aarav Mehta",
        password="admin123",
        role="admin",
        department=departments["Human Resources"],
    )
    manager = get_or_create_user(
        "manager@workdna.ai",
        name="Maya Rao",
        password="manager123",
        role="manager",
        department=departments["Engineering"],
    )
    nisha = get_or_create_user(
        "nisha@workdna.ai",
        name="Nisha Kapoor",
        password="employee123",
        role="employee",
        department=departments["Engineering"],
        manager=manager,
    )
    rohan = get_or_create_user(
        "rohan@workdna.ai",
        name="Rohan Iyer",
        password="employee123",
        role="employee",
        department=departments["Engineering"],
        manager=manager,
    )
    kabir = get_or_create_user(
        "kabir@workdna.ai",
        name="Kabir Shah",
        password="employee123",
        role="employee",
        department=departments["Quality Assurance"],
        manager=manager,
    )
    leah = get_or_create_user(
        "leah@workdna.ai",
        name="Leah Fernandes",
        password="employee123",
        role="employee",
        department=departments["Product Management"],
        manager=manager,
    )

    backend_team = get_or_create_team(
        "Backend Team",
        description="API delivery, backend reliability, and integration quality.",
        department=departments["Engineering"],
        manager=manager,
        leader=nisha,
        members=[nisha, rohan],
    )
    qa_team = get_or_create_team(
        "QA Team",
        description="Release validation, regression coverage, and quality checks.",
        department=departments["Quality Assurance"],
        manager=manager,
        leader=kabir,
        members=[kabir],
    )
    product_team = get_or_create_team(
        "Product Team",
        description="Workflow discovery, product delivery planning, and launch readiness.",
        department=departments["Product Management"],
        manager=manager,
        leader=leah,
        members=[leah],
    )

    now = datetime.utcnow()
    build_login = get_or_create_task(
        "Build Login API",
        description="Stabilize JWT login and protected API access.",
        priority="High",
        status="In Progress",
        category="Backend",
        deadline=now + timedelta(days=5),
        assigned_to=nisha,
        created_by=manager,
        department=departments["Engineering"],
        team=backend_team,
        progress=65,
    )
    dashboard_fix = get_or_create_task(
        "Dashboard UI Fix",
        description="Polish employee and manager dashboard spacing.",
        priority="Medium",
        status="To Do",
        category="Frontend",
        deadline=now + timedelta(days=7),
        assigned_to=rohan,
        created_by=manager,
        department=departments["UI/UX Design"],
        team=backend_team,
        progress=0,
    )
    testing_module = get_or_create_task(
        "Testing Module",
        description="Review release flows and validate critical user paths.",
        priority="Low",
        status="Review",
        category="QA",
        deadline=now + timedelta(days=3),
        assigned_to=kabir,
        created_by=manager,
        department=departments["Quality Assurance"],
        team=qa_team,
        progress=85,
    )
    product_workflow = get_or_create_task(
        "Product Workflow Mapping",
        description="Map product delivery handoffs and team workflow signals.",
        priority="Medium",
        status="Completed",
        category="Product",
        deadline=now + timedelta(days=10),
        assigned_to=leah,
        created_by=manager,
        department=departments["Product Management"],
        team=product_team,
        progress=100,
    )
    employee_cleanup = get_or_create_task(
        "Employee Dashboard Cleanup",
        description="Tighten employee dashboard cards, deadlines, and task previews.",
        priority="High",
        status="To Do",
        category="Frontend",
        deadline=now + timedelta(days=4),
        assigned_to=nisha,
        created_by=manager,
        department=departments["UI/UX Design"],
        team=backend_team,
        progress=0,
    )

    ensure_notification(admin, "Department setup completed", "Demo departments and teams are configured.", "department")
    ensure_notification(admin, "Manager assigned to Engineering", "Maya Rao is assigned to Engineering.", "user")
    ensure_notification(admin, "New employee profiles seeded", "Nisha, Rohan, Kabir, and Leah are ready.", "user")

    ensure_notification(manager, "Build Login API progress", "Nisha Kapoor updated Build Login API progress.", "task")
    ensure_notification(manager, "Testing Module review", "Kabir Shah submitted Testing Module for review.", "task")
    ensure_notification(manager, "Backend Team deadline", "Backend Team has Employee Dashboard Cleanup due soon.", "deadline")

    ensure_notification(nisha, "Build Login API assigned", "Build Login API is assigned to you.", "task")
    ensure_notification(nisha, "Employee Dashboard Cleanup assigned", "Employee Dashboard Cleanup is assigned to you.", "task")
    ensure_notification(rohan, "Dashboard UI Fix assigned", "Dashboard UI Fix is assigned to you.", "task")
    ensure_notification(kabir, "Testing Module assigned", "Testing Module is assigned to you.", "task")
    ensure_notification(leah, "Product Workflow Mapping assigned", "Product Workflow Mapping is assigned to you.", "task")

    ensure_message(
        chat_type="direct",
        team=backend_team,
        manager=manager,
        leader=nisha,
        sender=manager,
        receiver=nisha,
        text="Nisha, please review the login API flow today.",
    )
    ensure_message(
        chat_type="team",
        team=backend_team,
        manager=manager,
        leader=nisha,
        sender=manager,
        text="Backend Team, please prioritize login and dashboard fixes today.",
    )
    ensure_message(
        chat_type="team",
        team=backend_team,
        manager=manager,
        leader=nisha,
        sender=nisha,
        text="Backend Team update: login API fixes are in progress.",
    )

    db.session.commit()
    log("demo seed complete")
    log(
        "summary: "
        f"{Department.query.count()} departments, {User.query.count()} users, "
        f"{Team.query.count()} teams, {Task.query.count()} tasks, "
        f"{Notification.query.count()} notifications, {TeamMessage.query.count()} messages"
    )
    log(f"confirmed demo users: {admin.email}, {manager.email}, {nisha.email}")


def reset_database():
    log("reset requested: dropping all tables")
    db.drop_all()
    db.create_all()
    log("tables recreated")
    seed_data()


def create_seed_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    db.init_app(app)
    return app


if __name__ == "__main__":
    app = create_seed_app()
    with app.app_context():
        log(f"SQLite DB: {app.config['SQLALCHEMY_DATABASE_URI']}")
        if "--reset" in sys.argv:
            reset_database()
        else:
            db.create_all()
            seed_data()
