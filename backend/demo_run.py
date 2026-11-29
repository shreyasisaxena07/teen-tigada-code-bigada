"""Runs one complete demo with no keyboard input and saves a trace to /traces."""
import json
import os
import time
from datetime import datetime

import requests

BASE = "http://localhost:5001"
PAUSE_SECONDS = 4

SCENARIOS = [
    "normal",
    "excessive_irrigation",
    "expected_rainfall",
    "possible_leakage",
    "dry_field",
]


def post(path, body=None):
    return requests.post(BASE + path, json=body, timeout=10).json()


def get(path):
    return requests.get(BASE + path, timeout=10).json()


def main():
    print("=== AquaGuard AI automatic demo (simulated data) ===")
    post("/agent/reset")
    trace = {"started": datetime.now().isoformat(timespec="seconds"), "steps": []}

    for name in SCENARIOS:
        print(f"\n--- Scenario: {name} ---")
        post("/scenario", {"name": name})
        result = post("/agent/step")
        reading = get("/sensor-data")
        print("Sensor reading:", reading)
        print("Agent decision:", result.get("decision"))
        print("Action taken:  ", result.get("action"), "->", result.get("result"))
        trace["steps"].append(
            {"scenario": name, "sensor_reading": reading, "agent_result": result}
        )
        time.sleep(PAUSE_SECONDS)

    print("\n--- Kill switch test ---")
    print("Emergency stop:", post("/agent/emergency-stop"))
    blocked = post("/agent/step")
    print("Agent after emergency stop:", blocked)
    trace["steps"].append({"scenario": "kill_switch", "agent_result": blocked})
    post("/agent/reset")

    trace["audit_log"] = get("/logs")
    trace["alerts"] = get("/alerts")
    trace["analytics"] = get("/analytics")
    trace["note"] = "Simulated readings. Water savings are estimates, not measurements."

    folder = os.path.join(os.path.dirname(__file__), "..", "traces")
    os.makedirs(folder, exist_ok=True)
    filename = datetime.now().strftime("demo_run_%Y%m%d_%H%M%S.json")
    path = os.path.join(folder, filename)
    with open(path, "w") as f:
        json.dump(trace, f, indent=2)

    print("\nDemo complete. Trace saved to:", os.path.abspath(path))
    print("Estimated savings:", trace["analytics"]["estimated_water_saved_litres"], "L (estimate)")


if __name__ == "__main__":
    main()