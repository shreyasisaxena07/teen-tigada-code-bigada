# SAFETY.md: AquaGuard AI

AquaGuard AI is a **simulation**. It controls a simulated irrigation zone only.
It does not connect to real pumps, valves or sensors.
All sensor readings are simulated, and all water savings are **estimates**, not measurements.

## What the agent is allowed to do
- Turn the simulated irrigation zone ON or OFF.
- Raise an alert.
- Write a record to the audit log.

It cannot do anything else. It has no access to files, the network, or any other system.

## Guardrails (enforced by backend code, not by the AI)
| Guardrail | Value | What happens |
|---|---|---|
| Maximum water flow | 40 L/min | Irrigation is shut off and a critical alert is raised |
| Maximum continuous irrigation | 30 minutes (simulated) | Irrigation is forced OFF and a warning is raised |
| Invalid sensor data (moisture outside 0 to 100%) | n/a | The reading is ignored, a warning is raised, no action is taken |
| Allowed commands | "ON" or "OFF" only | Any other command is rejected |

These limits live in `CONFIG` in `backend/app.py`, so the farmer can change them.
The limits are demonstration values, not agricultural recommendations.

## Kill switch and manual control
- **Emergency Stop** (`POST /agent/emergency-stop`): stops the agent loop, turns irrigation OFF,
  and blocks every further agent action until a person calls `/agent/reset`.
- **Stop Agent** (`POST /agent/stop`): stops the loop without locking the system.
- **Manual override** (`POST /irrigation/control`): the farmer can turn irrigation ON or OFF directly.
  Manual commands are logged as "Farmer command".

## Audit trail
Every agent cycle and every emergency stop or manual command is saved to a SQLite database with:
time, scenario, observation, decision, action, result, water used and estimated water saved.
Alerts are stored separately. Read them at `GET /logs` and `GET /alerts`.

## Verification
After every command the backend reads the irrigation state back to check the action worked.
If it did not, the result is recorded as "FAILED verification" and a critical alert is raised.

## Failure behaviour
- Weather service down: the backend falls back to a clearly marked mock forecast.
- Agent error: the error is caught, an alert is raised, and the loop continues safely.
- Invalid sensor data: the cycle is skipped and nothing is changed.

## Known limitations
- Simulated data only, no real hardware.
- Savings figures are estimates.
- Manual override is not blocked by the flow and duration guardrails.