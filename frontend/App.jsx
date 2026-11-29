import { useCallback, useEffect, useState } from "react";
import {
  fetchLeakageSummary,
  fetchLeakageReadings,
  fetchSensorsAndOverview,
  fetchAgentLogs,
  fetchAnalytics,
  sendControlAction,
} from "./api/client";
import HeaderControls from "./components/HeaderControls";
import OverviewCards from "./components/OverviewCards";
import LiveSensors from "./components/LiveSensors";
import AgentActivity from "./components/AgentActivity";
import LeakageDetection from "./components/LeakageDetection";
import WaterAnalytics from "./components/WaterAnalytics";

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("aquaguard-theme") || "agritech"
  );

  const [systemState, setSystemState] = useState({
    agentRunning: true,
    mode: "AUTO",
    irrigationStatus: "ON",
    soilMoisture: 35,
    temperature: 29,
    rainfallProbability: 80,
    waterFlow: 25,
    totalWaterConsumed: 1420,
    estimatedWaterSaved: 485,
  });

  const [leakageSummary, setLeakageSummary] = useState(null);
  const [leakageReadings, setLeakageReadings] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

  function handleThemeChange(newTheme) {
    setTheme(newTheme);
    localStorage.setItem("aquaguard-theme", newTheme);
  }

  const refreshAll = useCallback(async () => {
    const [summaryRes, readingsRes, sensorsData, logsData, analyticsData] =
      await Promise.all([
        fetchLeakageSummary(),
        fetchLeakageReadings(),
        fetchSensorsAndOverview(),
        fetchAgentLogs(),
        fetchAnalytics(),
      ]);

    setBackendConnected(summaryRes.ok || readingsRes.ok);
    setLeakageSummary(summaryRes.data);
    setLeakageReadings(readingsRes.readings);
    setSystemState(sensorsData);
    setAgentLogs(logsData);
    setAnalytics(analyticsData);
    setLastUpdated(
      new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    );
  }, []);

  useEffect(() => {
    refreshAll();
    const timer = setInterval(refreshAll, 4000);
    return () => clearInterval(timer);
  }, [refreshAll]);

  async function handleControlAction(action) {
    setBusyAction(true);
    try {
      const updatedState = await sendControlAction(action);
      setSystemState(updatedState);
      const latestLogs = await fetchAgentLogs();
      setAgentLogs(latestLogs);
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <div
      data-theme={theme}
      className="min-h-screen bg-[#F6F8F5] text-slate-900 transition-colors duration-200"
    >
      <HeaderControls
        systemState={systemState}
        backendConnected={backendConnected}
        busyAction={busyAction}
        onControlAction={handleControlAction}
        theme={theme}
        onThemeChange={handleThemeChange}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <OverviewCards
          systemState={systemState}
          leakageSummary={leakageSummary}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LiveSensors systemState={systemState} lastUpdated={lastUpdated} />
          <AgentActivity
            logs={agentLogs}
            agentRunning={systemState.agentRunning}
            leakAlerts={leakageSummary?.possible_leak_alerts ?? 0}
          />
        </div>

        <LeakageDetection
          summary={leakageSummary}
          readings={leakageReadings}
          onDataUpdated={refreshAll}
          theme={theme}
        />

        <WaterAnalytics analytics={analytics} theme={theme} />
      </main>
    </div>
  );
}