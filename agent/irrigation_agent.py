from datetime import datetime
from agent.config import (
    AGENT_NAME, PLANNED_IRRIGATION_MINUTES, DEFAULT_FLOW,
)
from agent.decision_engine import analyse_irrigation
from agent.safety import check_safety
from agent.tools import (
    get_sensor_data, get_weather_data, control_irrigation,
    generate_alert, calculate_water_savings, save_activity_log,
)

# Converts a decision's action into a valve command
COMMAND_MAP = {"STOP": "STOP", "STOP_AND_ALERT": "STOP",
               "POSTPONE": "STOP", "START": "START"}

DEFAULT_CONTROLS = {
    "agent_enabled": True, "emergency_stop": False, "farmer_approved": True,
    "automatic_mode": True, "planned_duration_minutes": PLANNED_IRRIGATION_MINUTES,
}


class AquaGuardAgent:
    def __init__(self):
        self.agent_name = AGENT_NAME
        self.is_running = True
        self.activity_history = []

    def run_once(self, sensor_data=None, weather_data=None, controls=None):
        sensor_data = sensor_data or get_sensor_data()
        weather_data = weather_data or get_weather_data()
        controls = controls or dict(DEFAULT_CONTROLS)
        minutes = controls.get("planned_duration_minutes", PLANNED_IRRIGATION_MINUTES)
        zone = sensor_data.get("zone_id", "ZONE_01")
        status_before = sensor_data["irrigation_status"]

        # 1. Analyse
        d = analyse_irrigation(sensor_data, weather_data)

        # 2. Kill switch overrides every normal decision
        if controls.get("emergency_stop"):
            d = {"decision": "EMERGENCY_STOP", "action": "STOP",
                 "reason": "Emergency stop is active. Stopping all irrigation.",
                 "priority": "CRITICAL"}

        # 3. Safety check
        safety = check_safety(d["action"], sensor_data, controls)

        # 4. Execute (only if approved)
        status_after = status_before
        command = COMMAND_MAP.get(d["action"])
        executed = False
        if safety["approved"] and command:
            status_after = control_irrigation(command, status_before)
            executed = True

        # 5. Verify
        if d["action"] == "NO_ACTION":
            verification = "NO_ACTION_REQUIRED"
        elif not safety["approved"]:
            verification = "BLOCKED_BY_SAFETY"
        else:
            expected = "ON" if command == "START" else "OFF"
            verification = "ACTION_SUCCESSFUL" if status_after == expected else "ACTION_FAILED"

        # 6. Estimate savings (estimates only, not measured)
        saved = 0
        leak_prevented = 0
        if executed:
            flow = sensor_data["water_flow_lpm"]
            if d["decision"] == "EXCESSIVE_IRRIGATION":
                saved = calculate_water_savings(flow, minutes)
            elif d["decision"] == "RAIN_EXPECTED":
                saved = calculate_water_savings(DEFAULT_FLOW, minutes)
            elif d["decision"] == "POSSIBLE_LEAK":
                leak_prevented = calculate_water_savings(flow - DEFAULT_FLOW, minutes)

        # 7. Alerts
        alert = None
        if d["decision"] in ("POSSIBLE_LEAK", "EMERGENCY_STOP"):
            alert = generate_alert("CRITICAL", d["reason"], zone)
        elif not safety["approved"]:
            alert = generate_alert("WARNING",
                                   f"Action {d['action']} blocked: {safety['reason']}", zone)

        # 8. Build the result and save the audit log
        result = {
            "timestamp": datetime.now().isoformat(timespec="seconds"),
            "decision": d["decision"],
            "action": d["action"],
            "reason": d["reason"],
            "priority": d["priority"],
            "safety": safety,
            "irrigation_status": status_after,
            "estimated_water_saved_litres": saved,
            "estimated_leak_water_prevented_litres": leak_prevented,
            "alert": alert,
            "verification": verification,
            "sensor_data": sensor_data,
            "weather_data": weather_data,
        }
        self.activity_history.append(result)
        save_activity_log(result)
        return result