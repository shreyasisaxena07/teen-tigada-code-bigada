import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

try:
    from agent.irrigation_agent import AquaGuardAgent
    _real_agent = AquaGuardAgent()
    USING_STUB = False

    def run_cycle(sensor, weather, config):
        """Bridge between backend/app.py and Person 1's AquaGuardAgent."""
        sensor_data = {
            "soil_moisture_pct": sensor.get("soil_moisture", 0),
            "water_flow_lpm": sensor.get("water_flow", 0),
            "moisture_change_pct": sensor.get("moisture_change", 0),
            "irrigation_status": sensor.get("irrigation_status", "OFF"),
            "zone_id": sensor.get("zone_id", "ZONE_01"),
            "temperature_c": sensor.get("temperature", 25),
        }
        weather_data = {
            "rainfall_probability_pct": weather.get("rainfall_probability", 0),
        }

        result = _real_agent.run_once(sensor_data, weather_data)

        action = result.get("action")
        verified = result.get("verification") == "ACTION_SUCCESSFUL"
        irrigation_command = None
        if verified:
            if action == "START":
                irrigation_command = "ON"
            elif action in ("STOP", "STOP_AND_ALERT", "POSTPONE"):
                irrigation_command = "OFF"

        raw_alert = result.get("alert")
        formatted_alert = None
        if isinstance(raw_alert, dict):
            formatted_alert = {
                "level": str(raw_alert.get("level", "warning")).lower(),
                "message": (
                    raw_alert.get("message")
                    or raw_alert.get("reason")
                    or result.get("reason", "Alert triggered")
                ),
            }

        saved = result.get("estimated_water_saved_litres", 0) or result.get(
            "estimated_leak_water_prevented_litres", 0
        )

        return {
            "observation": (
                f"Moisture {sensor_data['soil_moisture_pct']}%, "
                f"Rain {weather_data['rainfall_probability_pct']}%, "
                f"Flow {sensor_data['water_flow_lpm']} L/min"
            ),
            "decision": f"{result.get('decision')}: {result.get('reason')}",
            "irrigation_command": irrigation_command,
            "alert": formatted_alert,
            "estimated_water_saved_litres": saved,
        }

except ImportError:
    USING_STUB = True

    def run_cycle(sensor, weather, config):
        """TEMPORARY agent if agent/ folder cannot be imported."""
        return {
            "observation": "Stub fallback active",
            "decision": "No change",
            "irrigation_command": None,
            "alert": None,
            "estimated_water_saved_litres": 0,
        }