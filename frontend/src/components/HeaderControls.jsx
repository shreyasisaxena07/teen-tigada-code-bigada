import {
  Sprout, Play, Square, ShieldAlert, Bot, Sliders,
  Wifi, WifiOff, Palette, RotateCcw, FlaskConical, SlidersHorizontal,
} from "lucide-react";

const THEME_OPTIONS = [
  { id: "agritech", label: "AgriGreen", dot: "bg-[#40916C]" },
  { id: "ocean", label: "Blue & Cyan", dot: "bg-[#06B6D4]" },
  { id: "navy", label: "Navy & White", dot: "bg-[#0F172A] border border-white/60" },
];

const SCENARIOS = [
  { id: "normal", label: "Normal Field" },
  { id: "dry_field", label: "Dry Field (Starts Water)" },
  { id: "expected_rainfall", label: "Rain Forecast (Saves Water)" },
  { id: "excessive_irrigation", label: "Excessive Irrigation (Saves Water)" },
  { id: "possible_leakage", label: "Possible Pipe Leakage" },
];

export default function HeaderControls({
  systemState,
  backendConnected,
  busyAction,
  onControlAction,
  onScenarioChange,
  theme,
  onThemeChange,
}) {
  const { agentRunning, killed, usingStubAgent, mode, simulated, scenario } =
    systemState;

  return (
    <header className="bg-[#1B4332] text-white shadow-md border-b border-[#2D6A4F] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#2D6A4F] text-[#D8F3DC]">
                <Sprout className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">AquaGuard AI</h1>
                <p className="text-xs text-[#B7E4C7]">
                  Autonomous Agricultural Irrigation &amp; Leakage Agent
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 ml-0 sm:ml-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                  backendConnected
                    ? "bg-[#2D6A4F] text-[#D8F3DC]"
                    : "bg-red-900/60 text-red-100 border border-red-400/40"
                }`}
              >
                {backendConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                {backendConnected ? "Backend :5001 Online" : "Backend :5001 Offline"}
              </span>

              {backendConnected && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#40916C] text-white">
                  {usingStubAgent ? "Agent: Stub" : "Real AI Agent Connected"}
                </span>
              )}

              {simulated && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-300/20 text-amber-100 border border-amber-300/40">
                  <FlaskConical className="w-3.5 h-3.5" />
                  Simulated data
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  agentRunning ? "bg-[#D8F3DC] text-[#1B4332]" : "bg-orange-100 text-[#9D0208]"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    agentRunning ? "bg-[#2D6A4F] animate-pulse" : "bg-[#D00000]"
                  }`}
                />
                {agentRunning ? "AGENT ACTIVE" : "AGENT STOPPED"}
              </span>

              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                  mode === "EMERGENCY_STOP"
                    ? "bg-[#D00000] text-white"
                    : mode === "MANUAL"
                    ? "bg-[#E85D04] text-white"
                    : "bg-[#40916C] text-white"
                }`}
              >
                MODE: {mode.replace("_", " ")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl self-start sm:self-auto">
            <Palette className="w-3.5 h-3.5 text-white/80 ml-1.5 mr-0.5" />
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onThemeChange(opt.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  theme === opt.id ? "bg-white text-slate-900 shadow-xs" : "text-white/85 hover:bg-white/10"
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onControlAction("start_agent")}
              disabled={busyAction || agentRunning || killed}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#40916C] hover:bg-[#52B788] disabled:opacity-50 text-white transition cursor-pointer disabled:cursor-not-allowed"
            >
              <Play className="w-3.5 h-3.5" />
              Start Agent
            </button>

            <button
              onClick={() => onControlAction("stop_agent")}
              disabled={busyAction || !agentRunning}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#2D6A4F] hover:bg-[#387D5E] disabled:opacity-50 text-white border border-[#52B788]/40 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <Square className="w-3.5 h-3.5" />
              Stop Agent
            </button>

            <button
              onClick={() => onControlAction("auto_mode")}
              disabled={busyAction}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === "AUTO" ? "bg-[#D8F3DC] text-[#1B4332]" : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              Automatic Mode
            </button>

            <button
              onClick={() => onControlAction("manual_override")}
              disabled={busyAction}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#E85D04]/90 hover:bg-[#E85D04] text-white transition cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              Manual Override
            </button>

            <button
              onClick={() => onControlAction("emergency_stop")}
              disabled={busyAction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#D00000] hover:bg-[#9D0208] text-white shadow-sm transition cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              Emergency Stop
            </button>

            {killed && (
              <button
                onClick={() => onControlAction("reset_kill_switch")}
                disabled={busyAction}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-900 shadow-sm transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Kill Switch
              </button>
            )}
          </div>

          {/* Scenario Switcher for Demoing Water Flow, Savings & Leaks */}
          <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-xl">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D8F3DC]" />
            <span className="text-[11px] font-semibold text-[#D8F3DC]">
              Scenario:
            </span>
            <select
              value={scenario || "normal"}
              disabled={busyAction}
              onChange={(e) => onScenarioChange(e.target.value)}
              className="bg-white text-slate-900 text-xs font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}