import time
from agent.irrigation_agent import AquaGuardAgent
from agent.tools import get_sensor_data, get_weather_data

INTERVAL_SECONDS = 5

agent = AquaGuardAgent()
controls = {
    "agent_enabled": True, "emergency_stop": False, "farmer_approved": True,
    "automatic_mode": True, "planned_duration_minutes": 10,
}

print("AQUAGUARD AI MONITORING STARTED (Ctrl+C to stop)")
try:
    while True:
        if controls["agent_enabled"]:
            r = agent.run_once(get_sensor_data(), get_weather_data(), controls)
            print(f"{r['timestamp']} | {r['decision']} | {r['action']} | "
                  f"irrigation {r['irrigation_status']} | {r['verification']}")
        time.sleep(INTERVAL_SECONDS)
except KeyboardInterrupt:
    print("\nMONITORING STOPPED")