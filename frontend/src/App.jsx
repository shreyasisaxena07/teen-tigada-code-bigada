import { useCallback, useEffect, useState } from "react";
import {
  fetchAgentDashboardData,
  sendControlAction,
  switchScenario,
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
    agentRunning: false,
    killed: false,
    usingStubAgent: false,
    simulated: true,
    scenario: "normal",
    leakFlowThreshold: 20,
    mode: "AUTO",
    irrigationStatus: "OFF",
    soilMoisture: 0,
    temperature: 0,
    rainfallProbability: 0,
    waterFlow: 0,
    totalWaterConsumed: 0,
    estimatedWaterSaved: 0,
  });

  const [alerts, setAlerts] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);
  const [analytics, setAnalytics] = useState({
    perCycleUsage: [],
    wastageReduction: [],
    irrigationHistory: [],
  });
  const [backendConnected, setBackendConnected] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [controlError, setControlError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  function handleThemeChange(newTheme) {
    setTheme(newTheme);
    localStorage.setItem("aquaguard-theme", newTheme);
  }

  const refreshAll = useCallback(async () => {
    const data = await fetchAgentDashboardData();
    setBackendConnected(data.connected);
    setSystemState(data.systemState);
    setAgentLogs(data.logs);
    setAlerts(data.alerts);
    setAnalytics(data.analytics);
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
    const timer = setInterval(refreshAll, 3000);
    return () => clearInterval(timer);
  }, [refreshAll]);

  async function handleControlAction(action) {
    setBusyAction(true);
    setControlError("");
    try {
      await sendControlAction(action, systemState.irrigationStatus);
      await refreshAll();
    } catch (err) {
      setControlError(err.message);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleScenarioChange(name) {
    setBusyAction(true);
    setControlError("");
    try {
      await switchScenario(name);
      await refreshAll();
    } catch (err) {
      setControlError(err.message);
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
        onScenarioChange={handleScenarioChange}
        theme={theme}
        onThemeChange={handleThemeChange}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {controlError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-xs font-semibold text-[#D00000]">
            {controlError}
          </div>
        )}

        <OverviewCards
          systemState={systemState}
          leakageSummary={{ possible_leak_alerts: alerts.length }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LiveSensors systemState={systemState} lastUpdated={lastUpdated} />
          <AgentActivity
            logs={agentLogs}
            agentRunning={systemState.agentRunning}
          />
        </div>

        <LeakageDetection
          alerts={alerts}
          waterFlow={systemState.waterFlow}
          leakFlowThreshold={systemState.leakFlowThreshold}
          theme={theme}
        />

        <WaterAnalytics analytics={analytics} theme={theme} />
      </main>
    </div>
  );
}