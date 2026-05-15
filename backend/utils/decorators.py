from functools import wraps

from flask import jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from models import User
from models.user import normalize_role


def current_user():
    user_id = get_jwt_identity()
    return User.query.get(int(user_id)) if user_id else None


def role_required(*roles):
    allowed_roles = {normalize_role(role) for role in roles}

    def wrapper(fn):
        @wraps(fn)
        @jwt_required()
        def decorated(*args, **kwargs):
            user = current_user()
            if not user or normalize_role(user.role) not in allowed_roles:
                return jsonify({"message": "You do not have access to this resource."}), 403
            return fn(*args, **kwargs)

        return decorated

    return wrapper
