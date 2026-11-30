const AGENT_API = import.meta.env.VITE_API_URL || "http://127.0.0.1:5001";

export async function fetchAgentDashboardData() {
  const [homeRes, sensorRes, statusRes, logsRes, alertsRes, analyticsRes] =
    await Promise.allSettled([
      fetch(`${AGENT_API}/`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${AGENT_API}/sensor-data`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${AGENT_API}/agent/status`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${AGENT_API}/logs`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${AGENT_API}/alerts`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${AGENT_API}/analytics`).then((r) => (r.ok ? r.json() : null)),
    ]);

  const home = homeRes.status === "fulfilled" ? homeRes.value : null;
  const sensor = sensorRes.status === "fulfilled" ? sensorRes.value : null;
  const status = statusRes.status === "fulfilled" ? statusRes.value : null;
  const rawLogs = logsRes.status === "fulfilled" ? logsRes.value : null;
  const rawAlerts = alertsRes.status === "fulfilled" ? alertsRes.value : null;
  const rawAnalytics =
    analyticsRes.status === "fulfilled" ? analyticsRes.value : null;

  const connected = Boolean(
    home || sensor || status || rawLogs || rawAlerts || rawAnalytics
  );

  const logsList = Array.isArray(rawLogs) ? rawLogs : rawLogs?.logs || [];
  const alertsList = Array.isArray(rawAlerts)
    ? rawAlerts
    : rawAlerts?.alerts || [];

  const isDescending =
    logsList.length > 1 &&
    logsList[0]?.id != null &&
    logsList[1]?.id != null &&
    logsList[0].id > logsList[1].id;

  const chronologicalLogs = isDescending ? [...logsList].reverse() : logsList;
  const newestFirstLogs = isDescending ? logsList : [...logsList].reverse();

  const sumUsedFromLogs = logsList.reduce(
    (acc, item) => acc + Number(item.water_used_litres ?? 0),
    0
  );
  const sumSavedFromLogs = logsList.reduce(
    (acc, item) => acc + Number(item.water_saved_litres ?? 0),
    0
  );

  const totalWaterConsumed = Number(
    rawAnalytics?.total_water_used ??
      rawAnalytics?.total_water_consumed ??
      rawAnalytics?.water_used_litres ??
      rawAnalytics?.water_used ??
      sumUsedFromLogs
  );

  const estimatedWaterSaved = Number(
    rawAnalytics?.total_water_saved ??
      rawAnalytics?.estimated_water_saved ??
      rawAnalytics?.water_saved_litres ??
      rawAnalytics?.water_saved ??
      sumSavedFromLogs
  );

  const systemState = {
    agentRunning: Boolean(status?.running),
    killed: Boolean(status?.killed),
    usingStubAgent: Boolean(status?.using_stub_agent),
    simulated: home?.simulated ?? true,
    scenario: status?.scenario || "—",
    leakFlowThreshold: Number(status?.config?.leak_flow_threshold ?? 20),
    mode: status?.killed
      ? "EMERGENCY_STOP"
      : status?.running
      ? "AUTO"
      : "MANUAL",
    irrigationStatus:
      sensor?.irrigation_status ?? sensor?.irrigationStatus ?? "OFF",
    soilMoisture: Number(sensor?.soil_moisture ?? sensor?.soilMoisture ?? 0),
    temperature: Number(sensor?.temperature ?? 0),
    rainfallProbability: Number(
      sensor?.rainfall_probability ?? sensor?.rainfallProbability ?? 0
    ),
    waterFlow: Number(sensor?.water_flow ?? sensor?.waterFlow ?? 0),
    totalWaterConsumed: Math.round(totalWaterConsumed * 10) / 10,
    estimatedWaterSaved: Math.round(estimatedWaterSaved * 10) / 10,
  };

  const formattedLogs = newestFirstLogs.map((entry, idx) => {
    const parts = [
      entry.observation,
      entry.decision,
      entry.action && entry.action !== "None" ? entry.action : null,
      entry.result,
    ].filter(Boolean);

    const text = parts.join(" — ") || entry.message || "Agent cycle executed";
    const lower = text.toLowerCase();

    const level =
      lower.includes("emergency") ||
      lower.includes("failed") ||
      lower.includes("leak")
        ? "danger"
        : lower.includes("warning") ||
          lower.includes("skip") ||
          lower.includes("postpon") ||
          lower.includes("override")
        ? "warning"
        : lower.includes("successful") || lower.includes("saved")
        ? "success"
        : "info";

    return {
      id: entry.id ?? idx,
      time: entry.time || entry.timestamp || entry.created_at || "—",
      message: text,
      level,
    };
  });

  const perCycleUsage = chronologicalLogs.map((item, idx) => ({
    cycle: `Cycle ${idx + 1}`,
    used: Number(item.water_used_litres ?? 0),
    saved: Number(item.water_saved_litres ?? 0),
  }));

  const wastageReduction = perCycleUsage.map((c) => {
    const denom = c.used + c.saved;
    return {
      cycle: c.cycle,
      reductionPct: denom > 0 ? Math.round((c.saved / denom) * 100) : 0,
    };
  });

  const irrigationHistory = newestFirstLogs
    .filter(
      (item) =>
        item.action === "Irrigation ON" || item.action === "Irrigation OFF"
    )
    .map((item) => ({
      time: item.time || item.timestamp || item.created_at || "—",
      scenario: item.scenario || "—",
      action: item.action,
      waterUsed: Number(item.water_used_litres ?? 0),
    }));

  return {
    connected,
    systemState,
    logs: formattedLogs,
    alerts: alertsList,
    analytics: { perCycleUsage, wastageReduction, irrigationHistory },
  };
}

export async function sendControlAction(
  action,
  currentIrrigationStatus = "OFF"
) {
  let url = "";
  let body = null;

  if (action === "start_agent") {
    url = `${AGENT_API}/agent/run`;
  } else if (action === "stop_agent") {
    url = `${AGENT_API}/agent/stop`;
  } else if (action === "emergency_stop") {
    url = `${AGENT_API}/agent/emergency-stop`;
  } else if (action === "reset_kill_switch") {
    url = `${AGENT_API}/agent/reset`;
  } else if (action === "manual_override") {
    await fetch(`${AGENT_API}/agent/stop`, { method: "POST" });
    url = `${AGENT_API}/irrigation/control`;
    body = { command: currentIrrigationStatus === "ON" ? "OFF" : "ON" };
  } else if (action === "auto_mode") {
    await fetch(`${AGENT_API}/agent/reset`, { method: "POST" });
    url = `${AGENT_API}/agent/run`;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Backend control command failed");
  }
  return data;
}

export async function askAgent(question, state = {}, leakAlerts = 0) {
  const q = question.toLowerCase();

  if (q.includes("leak") || q.includes("alert")) {
    return leakAlerts > 0
      ? `Backend reports ${leakAlerts} alert(s). Current water flow is ${state.waterFlow ?? 0} L/min (leak threshold: ${state.leakFlowThreshold ?? 20} L/min).`
      : `0 active alerts. Current water flow (${state.waterFlow ?? 0} L/min) is below the leak threshold (${state.leakFlowThreshold ?? 20} L/min).`;
  }
  if (q.includes("save") || q.includes("water")) {
    return `Live backend totals: ${state.totalWaterConsumed ?? 0} L consumed and ${state.estimatedWaterSaved ?? 0} L saved.`;
  }
  return `Agent is ${state.agentRunning ? "RUNNING" : "STOPPED"} (${state.mode || "AUTO"}). Moisture: ${state.soilMoisture ?? 0}%, Rain prob: ${state.rainfallProbability ?? 0}%, Flow: ${state.waterFlow ?? 0} L/min, Irrigation: ${state.irrigationStatus ?? "OFF"}.`;
}
export async function switchScenario(name) {
  const res = await fetch(`${AGENT_API}/scenario`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to switch scenario");
  }
  // Trigger one immediate AI cycle so the dashboard updates right away
  await fetch(`${AGENT_API}/agent/step`, { method: "POST" }).catch(() => {});
  return data;
}
