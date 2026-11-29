
import random
from datetime import datetime

# Your farm data, turned into scenarios.
# "flow" is the flow rate WHEN irrigation is ON. "trend" is how fast moisture rises while ON.
SCENARIOS = {
    "normal":               {"moisture": 35, "rain": 10, "flow": 12, "temp": 29, "status": "OFF", "trend": 2.5},  # your Farm A
    "excessive_irrigation": {"moisture": 85, "rain": 5,  "flow": 25, "temp": 28, "status": "ON",  "trend": 0.3},  # your Farm B
    "dry_field":            {"moisture": 20, "rain": 10, "flow": 8,  "temp": 30, "status": "OFF", "trend": 2.5},  # your Farm C
    "expected_rainfall":    {"moisture": 75, "rain": 90, "flow": 10, "temp": 27, "status": "ON",  "trend": 0.2},
    "possible_leakage":     {"moisture": 30, "rain": 5,  "flow": 30, "temp": 29, "status": "ON",  "trend": 0.0},
}

_state = {
    "scenario": "normal",
    "moisture": 35.0,
    "irrigation_status": "OFF",
    "force_bad_data": False,   # for testing invalid sensor input
}

def set_scenario(name):
    if name not in SCENARIOS:
        raise ValueError(f"Unknown scenario: {name}")
    s = SCENARIOS[name]
    _state["scenario"] = name
    _state["moisture"] = float(s["moisture"])
    _state["irrigation_status"] = s["status"]

def control_irrigation(command):
    """Simulated actuator. command must be 'ON' or 'OFF'."""
    if command not in ("ON", "OFF"):
        return False
    _state["irrigation_status"] = command
    return True

def get_sensor_data():
    s = SCENARIOS[_state["scenario"]]
    old = _state["moisture"]

    if _state["irrigation_status"] == "ON":
        _state["moisture"] += s["trend"] + random.uniform(-0.2, 0.2)
        flow = s["flow"] + random.uniform(-1, 1)
    else:
        _state["moisture"] -= 0.3
        flow = 0.0

    _state["moisture"] = max(0.0, min(100.0, _state["moisture"]))

    data = {
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "soil_moisture": round(_state["moisture"], 1),
        "moisture_change": round(_state["moisture"] - old, 2),
        "rainfall_probability": s["rain"],
        "water_flow": round(flow, 1),
        "temperature": s["temp"],
        "irrigation_status": _state["irrigation_status"],
        "simulated": True,
    }
    if _state["force_bad_data"]:
        data["soil_moisture"] = -999
    return data

def get_state():
    return dict(_state)

if __name__ == "__main__":
    # Quick self-test: runs only when you do `python3 sensors.py`
    for name in SCENARIOS:
        set_scenario(name)
        print(name, get_sensor_data())