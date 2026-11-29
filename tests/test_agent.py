from agent.irrigation_agent import AquaGuardAgent


def sensor(moisture, flow, change, status):
    return {"soil_moisture_pct": moisture, "water_flow_lpm": flow,
            "moisture_change_pct": change, "irrigation_status": status,
            "temperature_c": 29, "zone_id": "ZONE_01"}


def weather(rain):
    return {"rainfall_probability_pct": rain, "temperature_c": 29}


def controls(**changes):
    c = {"agent_enabled": True, "emergency_stop": False, "farmer_approved": True,
         "automatic_mode": True, "planned_duration_minutes": 10}
    c.update(changes)
    return c


agent = AquaGuardAgent()


def test_excessive_irrigation():
    r = agent.run_once(sensor(85, 15, 3, "ON"), weather(5), controls())
    assert r["decision"] == "EXCESSIVE_IRRIGATION"
    assert r["irrigation_status"] == "OFF"
    assert r["estimated_water_saved_litres"] == 150


def test_rain_expected():
    r = agent.run_once(sensor(40, 0, 0, "OFF"), weather(85), controls())
    assert r["decision"] == "RAIN_EXPECTED"
    assert r["action"] == "POSTPONE"
    assert r["irrigation_status"] == "OFF"


def test_leak_detected():
    r = agent.run_once(sensor(45, 40, 0, "ON"), weather(10), controls())
    assert r["decision"] == "POSSIBLE_LEAK"
    assert r["irrigation_status"] == "OFF"
    assert r["alert"] is not None


def test_irrigation_starts():
    r = agent.run_once(sensor(20, 0, 0, "OFF"), weather(10), controls())
    assert r["action"] == "START"
    assert r["irrigation_status"] == "ON"


def test_kill_switch_stops_running_irrigation():
    r = agent.run_once(sensor(20, 12, 3, "ON"), weather(10), controls(emergency_stop=True))
    assert r["decision"] == "EMERGENCY_STOP"
    assert r["irrigation_status"] == "OFF"


def test_kill_switch_blocks_start():
    r = agent.run_once(sensor(20, 0, 0, "OFF"), weather(10), controls(emergency_stop=True))
    assert r["irrigation_status"] == "OFF"


def test_manual_mode_blocks_agent():
    r = agent.run_once(sensor(85, 15, 3, "ON"), weather(5), controls(automatic_mode=False))
    assert r["verification"] == "BLOCKED_BY_SAFETY"
    assert r["irrigation_status"] == "ON"  # agent did not touch the valve


def test_farmer_approval_required_to_start():
    r = agent.run_once(sensor(20, 0, 0, "OFF"), weather(10), controls(farmer_approved=False))
    assert r["verification"] == "BLOCKED_BY_SAFETY"
    assert r["irrigation_status"] == "OFF"


def test_disabled_agent_does_nothing():
    r = agent.run_once(sensor(85, 15, 3, "ON"), weather(5), controls(agent_enabled=False))
    assert r["verification"] == "BLOCKED_BY_SAFETY"
    assert r["irrigation_status"] == "ON"


if __name__ == "__main__":
    tests = [v for k, v in list(globals().items()) if k.startswith("test_")]
    for t in tests:
        t()
        print("PASS:", t.__name__)
    print(f"\nAll {len(tests)} tests passed.")