import sqlite3
import json
from datetime import datetime

DB = "aquaguard.db"


def _conn():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c


def init_db():
    with _conn() as c:
        c.execute("""CREATE TABLE IF NOT EXISTS logs(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            time TEXT,
            scenario TEXT,
            observation TEXT,
            decision TEXT,
            action TEXT,
            result TEXT,
            water_used_litres REAL,
            water_saved_litres REAL,
            raw TEXT)""")
        c.execute("""CREATE TABLE IF NOT EXISTS alerts(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            time TEXT,
            level TEXT,
            message TEXT)""")


def add_log(e):
    with _conn() as c:
        c.execute(
            """INSERT INTO logs(time, scenario, observation, decision, action,
                                result, water_used_litres, water_saved_litres, raw)
               VALUES(?,?,?,?,?,?,?,?,?)""",
            (
                datetime.now().isoformat(timespec="seconds"),
                e.get("scenario"),
                e.get("observation"),
                e.get("decision"),
                e.get("action"),
                e.get("result"),
                e.get("water_used_litres", 0),
                e.get("water_saved_litres", 0),
                json.dumps(e),
            ),
        )


def add_alert(level, message):
    with _conn() as c:
        c.execute(
            "INSERT INTO alerts(time, level, message) VALUES(?,?,?)",
            (datetime.now().isoformat(timespec="seconds"), level, message),
        )


def get_logs(limit=50):
    with _conn() as c:
        rows = c.execute("SELECT * FROM logs ORDER BY id DESC LIMIT ?", (limit,))
        return [dict(r) for r in rows]


def get_alerts(limit=50):
    with _conn() as c:
        rows = c.execute("SELECT * FROM alerts ORDER BY id DESC LIMIT ?", (limit,))
        return [dict(r) for r in rows]


def get_analytics():
    with _conn() as c:
        t = c.execute(
            """SELECT COALESCE(SUM(water_used_litres), 0) AS used,
                      COALESCE(SUM(water_saved_litres), 0) AS saved,
                      COUNT(*) AS cycles
               FROM logs"""
        ).fetchone()
        a = c.execute("SELECT COUNT(*) AS n FROM alerts").fetchone()
        daily_rows = c.execute(
            """SELECT substr(time, 1, 10) AS day,
                      SUM(water_used_litres) AS used,
                      SUM(water_saved_litres) AS saved
               FROM logs GROUP BY day ORDER BY day"""
        )
        daily = [dict(r) for r in daily_rows]

    return {
        "total_water_used_litres": t["used"],
        "estimated_water_saved_litres": t["saved"],
        "agent_cycles": t["cycles"],
        "abnormalities": a["n"],
        "daily": daily,
        "note": "Simulated readings; savings are estimates, not measurements.",
    }