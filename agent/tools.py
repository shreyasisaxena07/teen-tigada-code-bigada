import json
import os
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOG_FILE = os.path.join(BASE_DIR, "traces", "activity_logs.jsonl")


# TOOL 1: simulated sensor data (Person 3's backend will replace this later)
def get_sensor_data():
    return {
        "soil_moisture_pct": 35,
        "water_flow_lpm": 12,
        "moisture_change_pct": 3,
        "irrigation_status": "ON",
        "temperature_c": 29,
        "zone_id": "ZONE_01",
    }


# TOOL 2: simulated weather data
def get_weather_data():
    return {"rainfall_probability_pct": 10, "temperature_c": 29}


# TOOL 3: simulated valve. Returns the new status.
def control_irrigation(command, current_status):
    if command == "STOP":
        return "OFF"
    if command == "START":
        return "ON"
    return current_status


# TOOL 4: create an alert
def generate_alert(level, message, zone_id):
    return {
        "level": level,
        "message": message,
        "zone_id": zone_id,
        "timestamp": datetime.now().isoformat(timespec="seconds"),
    }


# TOOL 5: estimate water saved (flow x minutes)
def calculate_water_savings(flow_lpm, minutes):
    return round(max(flow_lpm, 0) * minutes, 1)


# TOOL 6: append one line to the audit log
def save_activity_log(record):
    os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(json.dumps(record, default=str) + "\n")