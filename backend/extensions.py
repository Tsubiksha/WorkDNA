from flask_jwt_extended import JWTManager
from flask_sqlalchemy import SQLAlchemy
from flask_socketio import SocketIO


db = SQLAlchemy()
jwt = JWTManager()
socketio = SocketIO(
    async_mode="threading",
    cors_allowed_methods=["GET", "POST", "OPTIONS"],
    cors_allowed_origins="*",
)
