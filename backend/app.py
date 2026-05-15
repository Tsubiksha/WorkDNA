import re

from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import inspect, text

from config import Config
from extensions import db, jwt, socketio
from models import *  # noqa: F401,F403
import socket_events  # noqa: F401
from routes.analytics_routes import analytics_bp
from routes.auth_routes import auth_bp
from routes.department_routes import departments_bp
from routes.chat_routes import chat_bp, manager_chat_bp
from routes.mood_routes import mood_bp
from routes.notification_routes import notifications_bp
from routes.profile_routes import profile_bp
from routes.task_routes import tasks_bp
from routes.team_routes import employee_search_bp, teams_bp
from routes.user_routes import users_bp
from seed import seed_data
from utils.analytics_engine import overview_for, visible_tasks
from utils.decorators import current_user, role_required
from routes.team_routes import visible_teams


def ensure_schema_updates():
    inspector = inspect(db.engine)
    team_columns = [column["name"] for column in inspector.get_columns("teams")]
    if "status" not in team_columns:
        db.session.execute(text("ALTER TABLE teams ADD COLUMN status VARCHAR(30) DEFAULT 'Active'"))
        db.session.commit()
    task_columns = [column["name"] for column in inspector.get_columns("tasks")]
    if "assignment_type" not in task_columns:
        db.session.execute(text("ALTER TABLE tasks ADD COLUMN assignment_type VARCHAR(40) DEFAULT 'Employee'"))
        db.session.commit()
    if "team_id" not in task_columns:
        db.session.execute(text("ALTER TABLE tasks ADD COLUMN team_id INTEGER"))
        db.session.commit()
    message_columns = [column["name"] for column in inspector.get_columns("team_messages")]
    if "chat_type" not in message_columns:
        db.session.execute(text("ALTER TABLE team_messages ADD COLUMN chat_type VARCHAR(20) DEFAULT 'team'"))
        db.session.commit()
    if "manager_id" not in message_columns:
        db.session.execute(text("ALTER TABLE team_messages ADD COLUMN manager_id INTEGER"))
        db.session.commit()
    if "team_leader_id" not in message_columns:
        db.session.execute(text("ALTER TABLE team_messages ADD COLUMN team_leader_id INTEGER"))
        db.session.commit()
    if "receiver_id" not in message_columns:
        db.session.execute(text("ALTER TABLE team_messages ADD COLUMN receiver_id INTEGER"))
        db.session.commit()
    if "is_read" not in message_columns:
        db.session.execute(text("ALTER TABLE team_messages ADD COLUMN is_read BOOLEAN DEFAULT 0"))
        db.session.commit()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://10.249.236.97:5173",
        "http://10.118.41.97:5173",
        re.compile(r"^http://10\.\d{1,3}\.\d{1,3}\.\d{1,3}:5173$"),
        re.compile(r"^http://192\.168\.\d{1,3}\.\d{1,3}:5173$"),
        re.compile(r"^http://172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}:5173$"),
    ]
    # Socket.IO does not understand the regex origins Flask-CORS accepts above.
    # Vite is served on local/private IPs during development, so allow those
    # websocket handshakes instead of pinning the list to one changing address.
    socket_allowed_origins = "*"
    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )
    db.init_app(app)
    jwt.init_app(app)
    socketio.init_app(
        app,
        async_mode="threading",
        cors_allowed_origins=socket_allowed_origins,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(departments_bp)
    app.register_blueprint(tasks_bp)
    app.register_blueprint(mood_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(manager_chat_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(teams_bp)
    app.register_blueprint(employee_search_bp)
    app.register_blueprint(analytics_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "healthy", "service": "WorkDNA AI"})

    @app.get("/api/manager/dashboard")
    @role_required("manager")
    def manager_dashboard_alias():
        user = current_user()
        return jsonify({
            "overview": overview_for(user),
            "teams": [team.to_dict() for team in visible_teams(user)],
            "tasks": [task.to_dict() for task in visible_tasks(user)],
        })

    @app.get("/api/employee/dashboard")
    @role_required("employee")
    def employee_dashboard_alias():
        user = current_user()
        return jsonify({
            "overview": overview_for(user),
            "tasks": [task.to_dict() for task in visible_tasks(user)],
            "teams": [team.to_dict() for team in visible_teams(user)],
        })

    @app.get("/api/team-workspace")
    @role_required("employee")
    def employee_team_workspace_alias():
        user = current_user()
        return jsonify([team.to_dict() for team in visible_teams(user)])

    with app.app_context():
        print(f"[startup] SQLite DB: {app.config['SQLALCHEMY_DATABASE_URI']}")
        db.create_all()
        print("[startup] tables created/verified")
        ensure_schema_updates()
        seed_data()

    return app


app = create_app()


if __name__ == "__main__":
    print("[startup] backend running on port 8080")
    socketio.run(app, host="0.0.0.0", debug=True, port=8080, allow_unsafe_werkzeug=True)
