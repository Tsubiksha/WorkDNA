from flask import Blueprint, jsonify, request

from extensions import db
from models import Department
from utils.decorators import role_required

departments_bp = Blueprint("departments", __name__, url_prefix="/api/departments")


def department_name_exists(name, department_id=None):
    query = Department.query.filter(db.func.lower(Department.name) == name.lower())
    if department_id:
        query = query.filter(Department.id != department_id)
    return query.first() is not None


@departments_bp.get("")
@role_required("Admin", "Manager", "Employee")
def list_departments():
    return jsonify([department.to_dict() for department in Department.query.order_by(Department.name).all()])


@departments_bp.post("")
@role_required("Admin")
def create_department():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    description = (data.get("description") or "").strip()

    if not name:
        return jsonify({"message": "Department name is required."}), 400
    if department_name_exists(name):
        return jsonify({"message": "A department with this name already exists."}), 409

    department = Department(name=name, description=description)
    db.session.add(department)
    db.session.commit()
    return jsonify(department.to_dict()), 201


@departments_bp.put("/<int:department_id>")
@role_required("Admin")
def update_department(department_id):
    department = Department.query.get_or_404(department_id)
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    description = (data.get("description") or "").strip()

    if not name:
        return jsonify({"message": "Department name is required."}), 400
    if department_name_exists(name, department.id):
        return jsonify({"message": "A department with this name already exists."}), 409

    department.name = name
    department.description = description
    db.session.commit()
    return jsonify(department.to_dict())


@departments_bp.delete("/<int:department_id>")
@role_required("Admin")
def delete_department(department_id):
    department = Department.query.get_or_404(department_id)

    if department.users:
        return jsonify({"message": "This department has employees assigned. Reassign employees before deleting."}), 400

    db.session.delete(department)
    db.session.commit()
    return jsonify({"message": "Department deleted successfully."})
