import os
import sys

import pytest

# Let the tests find the backend code
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

import app as app_module
import db
import sensors


@pytest.fixture
def client(tmp_path, monkeypatch):
    """A fresh test client with a temporary database, so real data is untouched."""
    monkeypatch.setattr(db, "DB", str(tmp_path / "test.db"))
    db.init_db()
    app_module.agent.update({"running": False, "killed": False, "irrigating_cycles": 0})
    sensors._state["force_bad_data"] = False
    return app_module.app.test_client()


def run_scenario(client, name):
    client.post("/scenario", json={"name": name})
    return client.post("/agent/step").get_json()


@pytest.mark.parametrize(
    "scenario, expected_action",
    [
        ("normal", "Irrigation ON"),
        ("dry_field", "Irrigation ON"),
        ("excessive_irrigation", "Irrigation OFF"),
        ("expected_rainfall", "Irrigation OFF"),
        ("possible_leakage", "Irrigation OFF"),
    ],
)
def test_agent_takes_correct_action(client, scenario, expected_action):
    result = run_scenario(client, scenario)
    assert result["action"] == expected_action
    assert result["result"] == "Successful"


def test_leak_raises_alert(client):
    run_scenario(client, "possible_leakage")
    alerts = client.get("/alerts").get_json()
    assert len(alerts) >= 1


def test_excessive_irrigation_records_savings(client):
    result = run_scenario(client, "excessive_irrigation")
    assert result["water_saved_litres"] > 0


def test_every_cycle_is_logged(client):
    run_scenario(client, "normal")
    run_scenario(client, "possible_leakage")
    logs = client.get("/logs").get_json()
    assert len(logs) == 2


def test_invalid_sensor_data_is_rejected(client):
    sensors._state["force_bad_data"] = True
    client.post("/scenario", json={"name": "normal"})
    result = client.post("/agent/step").get_json()
    assert "error" in result
    sensors._state["force_bad_data"] = False


def test_kill_switch_blocks_agent(client):
    client.post("/agent/emergency-stop")
    result = client.post("/agent/step").get_json()
    assert result["error"] == "Kill switch active"
    assert sensors.get_state()["irrigation_status"] == "OFF"


def test_reset_after_emergency_stop(client):
    client.post("/agent/emergency-stop")
    client.post("/agent/reset")
    result = run_scenario(client, "normal")
    assert "error" not in result


def test_manual_override_accepts_valid_command(client):
    response = client.post("/irrigation/control", json={"command": "ON"})
    assert response.get_json()["success"] is True


def test_manual_override_rejects_invalid_command(client):
    response = client.post("/irrigation/control", json={"command": "MAYBE"})
    assert response.get_json()["success"] is False


def test_unknown_scenario_returns_error(client):
    response = client.post("/scenario", json={"name": "does_not_exist"})
    assert response.status_code == 400