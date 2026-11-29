from agent.config import MAX_IRRIGATION_DURATION, MAX_ALLOWED_FLOW

STOP_LIKE = {"STOP", "STOP_AND_ALERT", "POSTPONE"}


def check_safety(action, sensor_data, controls):
    # Treat STOP_AND_ALERT and POSTPONE as a stop operation
    if action in STOP_LIKE:
        action = "STOP"

    # CHECK 1: Kill switch. Only stopping is allowed.
    if controls.get("emergency_stop", False):
        return {"approved": action in ("STOP", "NO_ACTION"),
                "reason": "Emergency stop activated."}

    # CHECK 2: Agent disabled
    if not controls.get("agent_enabled", True):
        return {"approved": False, "reason": "Agent is disabled."}

    # CHECK 3: Nothing to execute
    if action == "NO_ACTION":
        return {"approved": True, "reason": "No action to execute."}

    # CHECK 4: Manual override
    if not controls.get("automatic_mode", True):
        return {"approved": False,
                "reason": "Automatic mode is off. Manual control required."}

    # CHECK 5: Extra rules for starting irrigation
    if action == "START":
        if not controls.get("farmer_approved", False):
            return {"approved": False, "reason": "Farmer approval required to start."}
        if controls.get("planned_duration_minutes", 10) > MAX_IRRIGATION_DURATION:
            return {"approved": False,
                    "reason": f"Planned duration exceeds {MAX_IRRIGATION_DURATION} min."}
        if sensor_data.get("water_flow_lpm", 0) > MAX_ALLOWED_FLOW:
            return {"approved": False, "reason": "Flow exceeds safe limit."}

    return {"approved": True, "reason": "Approved by safety checks."}