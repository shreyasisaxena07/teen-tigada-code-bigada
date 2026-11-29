import os
import requests

# Change these to your farm's location if you want local weather.
LAT = float(os.getenv("FARM_LAT", "20.59"))
LON = float(os.getenv("FARM_LON", "78.96"))


def get_weather(fallback_rain=10):
    """Gets the rain forecast. If the internet or API fails, returns a safe fake value."""
    try:
        r = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": LAT,
                "longitude": LON,
                "hourly": "precipitation_probability",
                "forecast_days": 1,
            },
            timeout=5,
        )
        r.raise_for_status()
        probs = r.json()["hourly"]["precipitation_probability"][:6]
        return {"rainfall_probability": max(probs), "source": "open-meteo"}
    except Exception as e:
        return {
            "rainfall_probability": fallback_rain,
            "source": "mock-fallback",
            "error": str(e),
        }