import os
import threading
import time

from flask import Flask, jsonify, request
from flask_cors import CORS

import sensors
import db
import weather
from agent_adapter import run_cycle, USING_STUB

app = Flask(__name__)
CORS(app)
db.init_db()

# Safety limits and settings (guardrails)
CONFIG = {
    "moisture_low": 40,
    "moisture_high": 70,
    "leak_flow_threshold": 20,
    "max_flow": 40,                # guardrail: max allowed water flow (L/min)
    "max_irrigation_minutes": 30,  # guardrail: max continuous irrigation time
    "cycle_seconds": 5,            # how often the agent runs
    "minutes_per_cycle": 5,        # simulated minutes each cycle represents
}

agent = {"running": False, "killed": False, "thread": None, "irrigating_cycles": 0}
latest = {"sensor": None}


def execute_cycle():
    """One full agent run: read sensors -> decide -> act -> verify -> log."""
    if agent["killed"]:
        return {"error": "Kill switch active"}

    sensor = sensors.get_sensor_data()
    scenario = sensors.get_state()["scenario"]

    # Safety: reject invalid sensor data
    if not (0 <= sensor["soil_moisture"] <= 100):
        db.add_alert("warning", "Invalid sensor reading ignored")
        db.add_log({
            "scenario": scenario,
            "observation": "Invalid sensor data",
            "decision": "Skip cycle",
            "action": "None",
            "result": "Safe fallback",
        })
        return {"error": "invalid sensor data"}

    latest["sensor"] = sensor

    # For repeatable demos, rain probability comes from the scenario.
    weather_data = {"rainfall_probability": sensor["rainfall_probability"], "source": "scenario"}

    # Guardrail: maximum flow
    if sensor["water_flow"] > CONFIG["max_flow"]:
        sensors.control_irrigation("OFF")
        db.add_alert("critical", "Max flow limit exceeded, irrigation shut off")

    water_used = sensor["water_flow"] * CONFIG["minutes_per_cycle"]

    # Ask the agent what to do
    result = run_cycle(sensor, weather_data, CONFIG)
    command = result.get("irrigation_command")
    action = "None"
    outcome = "No action needed"

    # Guardrail: maximum irrigation duration
    if sensor["irrigation_status"] == "ON":
        agent["irrigating_cycles"] += 1
        minutes_on = agent["irrigating_cycles"] * CONFIG["minutes_per_cycle"]
        if minutes_on > CONFIG["max_irrigation_minutes"]:
            command = "OFF"
            db.add_alert("warning", "Max irrigation duration reached")
    else:
        agent["irrigating_cycles"] = 0

    # Do the action and verify it worked
    if command:
        sensors.control_irrigation(command)
        verified = sensors.get_state()["irrigation_status"] == command
        action = f"Irrigation {command}"
        outcome = "Successful" if verified else "FAILED verification"
        if not verified:
            db.add_alert("critical", f"Action {action} failed verification")

    if result.get("alert"):
        db.add_alert(result["alert"]["level"], result["alert"]["message"])

    entry = {
        "scenario": scenario,
        "observation": result["observation"],
        "decision": result["decision"],
        "action": action,
        "result": outcome,
        "water_used_litres": water_used,
        "water_saved_litres": result.get("estimated_water_saved_litres", 0),
    }
    db.add_log(entry)
    return entry


DEMO_ROTATION = [
    "dry_field",
    "expected_rainfall",
    "excessive_irrigation",
    "possible_leakage",
    "normal",
]


def loop():
    """Runs the agent again and again in the background."""
    step = 0
    while agent["running"] and not agent["killed"]:
        try:
            if step > 0 and step % 3 == 0:
                next_sc = DEMO_ROTATION[(step // 3) % len(DEMO_ROTATION)]
                sensors.set_scenario(next_sc)
            execute_cycle()
            step += 1
        except Exception as e:
            db.add_alert("critical", f"Agent error: {e}")
        time.sleep(CONFIG["cycle_seconds"])


# ---------------- API endpoints ----------------

@app.get("/")
def home():
    return jsonify({"message": "AquaGuard backend is running", "simulated": True})


@app.get("/sensor-data")
def sensor_data():
    return jsonify(latest["sensor"] or sensors.get_sensor_data())


@app.get("/weather")
def weather_route():
    return jsonify(weather.get_weather())


@app.post("/agent/run")
def agent_run():
    if agent["killed"]:
        return jsonify({"error": "Kill switch active. Call /agent/reset first"}), 403
    if not agent["running"]:
        agent["running"] = True
        agent["thread"] = threading.Thread(target=loop, daemon=True)
        agent["thread"].start()
    return jsonify({"status": "running"})


@app.post("/agent/step")
def agent_step():
    return jsonify(execute_cycle())


@app.post("/agent/stop")
def agent_stop():
    agent["running"] = False
    return jsonify({"status": "stopped"})


@app.post("/agent/emergency-stop")
def emergency_stop():
    agent["running"] = False
    agent["killed"] = True
    sensors.control_irrigation("OFF")
    db.add_alert("critical", "EMERGENCY STOP activated")
    db.add_log({
        "observation": "Emergency stop pressed",
        "decision": "Kill switch",
        "action": "Irrigation OFF",
        "result": "Successful",
    })
    return jsonify({"status": "emergency_stopped"})


@app.post("/agent/reset")
def agent_reset():
    agent["killed"] = False
    return jsonify({"status": "ready"})


@app.post("/irrigation/control")
def irrigation_control():
    command = request.json.get("command")
    ok = sensors.control_irrigation(command)
    db.add_log({
        "observation": "Manual override",
        "decision": "Farmer command",
        "action": f"Irrigation {command}",
        "result": "Successful" if ok else "Invalid command",
    })
    return jsonify({"success": ok})


@app.post("/scenario")
def scenario():
    name = request.json.get("name")
    try:
        sensors.set_scenario(name)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    return jsonify({"scenario": name})


@app.get("/agent/status")
def status():
    return jsonify({
        "running": agent["running"],
        "killed": agent["killed"],
        "using_stub_agent": USING_STUB,
        "config": CONFIG,
        "scenario": sensors.get_state()["scenario"],
    })


@app.get("/alerts")
def alerts():
    return jsonify(db.get_alerts())


@app.get("/analytics")
def analytics():
    return jsonify(db.get_analytics())


@app.get("/logs")
def logs():
    return jsonify(db.get_logs())

@app.get("/dashboard")
def dashboard():

    sensor = latest["sensor"]

    if not sensor:
        sensor = sensors.get_sensor_data()

    analytics = db.get_analytics()

    alerts = db.get_alerts()

    agent_state = {
        "running": agent["running"],
        "killed": agent["killed"]
    }

    return jsonify({

        "soil_moisture":
            sensor.get("soil_moisture", 0),

        "irrigation_status":
            sensor.get("irrigation_status", "OFF"),

        "water_consumed":
            analytics.get("total_water_used", 0),

        "water_saved":
            analytics.get("total_water_saved", 0),

        "abnormalities":
            len(alerts),

        "agent_running":
            agent_state["running"],

        "agent_killed":
            agent_state["killed"]
    })
if __name__ == "__main__":
    agent["running"] = True
    agent["thread"] = threading.Thread(target=loop, daemon=True)
    agent["thread"].start()
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5001)), debug=False)
