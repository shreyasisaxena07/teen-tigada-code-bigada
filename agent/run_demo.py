from agent.irrigation_agent import AquaGuardAgent

agent = AquaGuardAgent()
controls = {
    "agent_enabled": True, "emergency_stop": False, "farmer_approved": True,
    "automatic_mode": True, "planned_duration_minutes": 10,
}


def sensor(moisture, flow, change, status):
    return {"soil_moisture_pct": moisture, "water_flow_lpm": flow,
            "moisture_change_pct": change, "irrigation_status": status,
            "temperature_c": 29, "zone_id": "ZONE_01"}


def weather(rain):
    return {"rainfall_probability_pct": rain, "temperature_c": 29}


scenarios = [
    ("EXCESSIVE IRRIGATION", sensor(85, 15, 3, "ON"), weather(5)),
    ("RAINFALL EXPECTED", sensor(40, 0, 0, "OFF"), weather(85)),
    ("POSSIBLE PIPELINE LEAK", sensor(45, 40, 0, "ON"), weather(10)),
    ("NORMAL IRRIGATION", sensor(20, 0, 0, "OFF"), weather(10)),
]

for name, s, w in scenarios:
    r = agent.run_once(s, w, controls)
    print("=" * 50)
    print("SCENARIO:", name)
    print("DECISION:", r["decision"])
    print("ACTION:", r["action"])
    print("REASON:", r["reason"])
    print("IRRIGATION:", r["irrigation_status"])
    print("ESTIMATED WATER SAVED:", r["estimated_water_saved_litres"], "litres")
    print("ESTIMATED LEAK WATER PREVENTED:", r["estimated_leak_water_prevented_litres"], "litres")
    print("ALERT:", r["alert"]["message"] if r["alert"] else "None")
    print("VERIFICATION:", r["verification"])