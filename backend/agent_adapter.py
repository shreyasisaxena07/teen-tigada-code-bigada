import sys
import os

# Lets this file find the agent folder that your teammate (Person 1) will create.
sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

try:
    from agent.agent import run_cycle  # the REAL agent from Person 1
    USING_STUB = False
except ImportError:
    USING_STUB = True

    def run_cycle(sensor, weather, config):
        """TEMPORARY agent so we can test. Person 1's real agent replaces this."""
        m = sensor["soil_moisture"]
        rain = weather["rainfall_probability"]
        flow = sensor["water_flow"]

        # Leak: high flow, moisture not rising, soil NOT already wet
        if (
            flow > config["leak_flow_threshold"]
            and sensor["moisture_change"] < 2
            and m < config["moisture_high"]
        ):
            return {
                "observation": "High flow but soil moisture not rising",
                "decision": "Possible leak: stop zone",
                "irrigation_command": "OFF",
                "alert": {"level": "critical", "message": "Possible pipeline leak detected"},
                "estimated_water_saved_litres": 0,
            }

        # Rain expected and soil already moist
        if m > config["moisture_high"] and rain > 60:
            return {
                "observation": "Soil already moist and rain expected",
                "decision": "Postpone irrigation",
                "irrigation_command": "OFF",
                "alert": None,
                "estimated_water_saved_litres": 120,
            }

        # Soil already moist, irrigation wasting water
        if m > config["moisture_high"]:
            return {
                "observation": "Soil moisture already sufficient",
                "decision": "Stop excessive irrigation",
                "irrigation_command": "OFF",
                "alert": None,
                "estimated_water_saved_litres": 80,
            }

        # Soil dry and no rain
        if m < config["moisture_low"] and rain < 30:
            return {
                "observation": "Soil dry and no rain expected",
                "decision": "Start irrigation",
                "irrigation_command": "ON",
                "alert": None,
                "estimated_water_saved_litres": 0,
            }

        return {
            "observation": "Conditions are fine",
            "decision": "No change",
            "irrigation_command": None,
            "alert": None,
            "estimated_water_saved_litres": 0,
        }