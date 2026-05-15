from flask import Blueprint, jsonify

from utils.analytics_engine import (
    office_pulse_payload,
    overview_for,
    productivity_drift_payload,
    silent_employee_alerts,
    team_chemistry_payload,
    work_dna_payload,
)
from utils.decorators import current_user, role_required

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.get("/overview")
@role_required("Admin", "Manager", "Employee")
def overview():
    return jsonify(overview_for(current_user()))


@analytics_bp.get("/admin")
@role_required("Admin")
def admin_overview_alias():
    return jsonify(overview_for(current_user()))


@analytics_bp.get("/manager")
@role_required("Manager")
def manager_overview_alias():
    return jsonify(overview_for(current_user()))


@analytics_bp.get("/office-pulse")
@role_required("Admin", "Manager")
def office_pulse():
    return jsonify(office_pulse_payload())


@analytics_bp.get("/work-dna")
@role_required("Admin", "Manager", "Employee")
def work_dna():
    return jsonify(work_dna_payload(current_user()))


@analytics_bp.get("/silent-employees")
@role_required("Admin", "Manager")
def silent_employees():
    return jsonify(silent_employee_alerts(current_user()))


@analytics_bp.get("/team-chemistry")
@role_required("Admin", "Manager")
def team_chemistry():
    return jsonify(team_chemistry_payload(current_user()))


@analytics_bp.get("/productivity-drift")
@role_required("Admin", "Manager")
def productivity_drift():
    return jsonify(productivity_drift_payload(current_user()))
