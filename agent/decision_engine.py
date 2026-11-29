from agent.config import (
    LOW_SOIL_MOISTURE, HIGH_SOIL_MOISTURE, HIGH_RAIN_PROBABILITY,
    MAX_NORMAL_FLOW, MIN_MOISTURE_CHANGE,
)


def _result(decision, action, reason, priority):
    return {"decision": decision, "action": action,
            "reason": reason, "priority": priority}


def analyse_irrigation(sensor_data, weather_data):
    soil = sensor_data["soil_moisture_pct"]
    flow = sensor_data["water_flow_lpm"]
    change = sensor_data["moisture_change_pct"]
    running = sensor_data["irrigation_status"] == "ON"
    rain = weather_data["rainfall_probability_pct"]

    # 1. Possible leak (highest priority)
    if running and (
        flow > MAX_NORMAL_FLOW
        or (flow > 0.8 * MAX_NORMAL_FLOW and change < MIN_MOISTURE_CHANGE)
    ):
        return _result(
            "POSSIBLE_LEAK", "STOP_AND_ALERT",
            f"Water flow is {flow} L/min (normal max {MAX_NORMAL_FLOW}) while soil "
            f"moisture is changing by only {change}%. Possible pipeline leak.",
            "CRITICAL",
        )

    # 2. Soil already moist enough
    if soil >= HIGH_SOIL_MOISTURE:
        if running:
            return _result(
                "EXCESSIVE_IRRIGATION", "STOP",
                f"Soil moisture is {soil}%, above the {HIGH_SOIL_MOISTURE}% threshold, "
                "while irrigation is running. Stopping to avoid wasting water.",
                "HIGH",
            )
        return _result("SOIL_SUFFICIENT", "NO_ACTION",
                       f"Soil moisture is {soil}%. No irrigation needed.", "LOW")

    # 3. Rain expected
    if rain >= HIGH_RAIN_PROBABILITY:
        return _result(
            "RAIN_EXPECTED", "POSTPONE",
            f"Rainfall probability is {rain}%. Postponing irrigation.",
            "MEDIUM",
        )

    # 4. Soil dry -> irrigate
    if soil < LOW_SOIL_MOISTURE:
        if running:
            return _result("IRRIGATION_REQUIRED", "NO_ACTION",
                           f"Soil moisture is {soil}% and irrigation is already running.",
                           "LOW")
        return _result("IRRIGATION_REQUIRED", "START",
                       f"Soil moisture is {soil}%, below the {LOW_SOIL_MOISTURE}% "
                       "threshold, and no rain is expected. Starting irrigation.",
                       "MEDIUM")

    return _result("NORMAL", "NO_ACTION",
                   f"Soil moisture is {soil}%, within the normal range.", "LOW")