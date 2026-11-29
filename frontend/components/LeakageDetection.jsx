import { useEffect, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  AlertTriangle,
  Activity,
  MapPin,
  Search,
  Database,
  Zap,
  Sparkles,
  Trash2,
} from "lucide-react";
import { registerPipeline, submitReading } from "../api/client";
import IndiaMap from "./IndiaMap";

const API_BASE =
  window.location.hostname === "localhost"
    ? "http://127.0.0.1:5000"
    : `http://${window.location.hostname}:5000`;

const STATE_DEFAULTS = {
  "Andhra Pradesh": ["Visakhapatnam", "AP"],
  "Arunachal Pradesh": ["Itanagar", "AR"],
  Assam: ["Guwahati", "AS"],
  Bihar: ["Patna", "BR"],
  Chhattisgarh: ["Raipur", "CG"],
  Goa: ["Panaji", "GA"],
  Gujarat: ["Surat", "GJ"],
  Haryana: ["Karnal", "HR"],
  "Himachal Pradesh": ["Shimla", "HP"],
  Jharkhand: ["Ranchi", "JH"],
  Karnataka: ["Bengaluru", "KA"],
  Kerala: ["Kochi", "KL"],
  "Madhya Pradesh": ["Indore", "MP"],
  Maharashtra: ["Nashik", "MH"],
  Manipur: ["Imphal", "MN"],
  Meghalaya: ["Shillong", "ML"],
  Mizoram: ["Aizawl", "MZ"],
  Nagaland: ["Kohima", "NL"],
  Odisha: ["Cuttack", "OD"],
  Punjab: ["Ludhiana", "PB"],
  Rajasthan: ["Jaipur", "RJ"],
  Sikkim: ["Gangtok", "SK"],
  "Tamil Nadu": ["Coimbatore", "TN"],
  Telangana: ["Hyderabad", "TS"],
  Tripura: ["Agartala", "TR"],
  "Uttar Pradesh": ["Lucknow", "UP"],
  Uttarakhand: ["Dehradun", "UK"],
  "West Bengal": ["Kolkata", "WB"],
  "Andaman and Nicobar Islands": ["Port Blair", "AN"],
  Chandigarh: ["Chandigarh", "CH"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Daman", "DD"],
  Delhi: ["New Delhi", "DL"],
  "Jammu and Kashmir": ["Srinagar", "JK"],
  Ladakh: ["Leh", "LA"],
  Lakshadweep: ["Kavaratti", "LD"],
  Puducherry: ["Puducherry", "PY"],
};

const ALL_STATES = Object.keys(STATE_DEFAULTS);

const DEMO_STATES_SAMPLE = [
  { state: "Maharashtra", inlet: 40, outlet: 26 },
  { state: "Punjab", inlet: 45, outlet: 45 },
  { state: "Karnataka", inlet: 38, outlet: 35 },
  { state: "Tamil Nadu", inlet: 42, outlet: 42 },
  { state: "Gujarat", inlet: 50, outlet: 34 },
  { state: "Rajasthan", inlet: 30, outlet: 28 },
  { state: "Uttar Pradesh", inlet: 44, outlet: 44 },
  { state: "Kerala", inlet: 36, outlet: 36 },
  { state: "West Bengal", inlet: 40, outlet: 37 },
  { state: "Telangana", inlet: 46, outlet: 31 },
];

function buildAutoPipelineId(state, city) {
  const code = STATE_DEFAULTS[state]?.[1] || "IN";
  const cleanCity = city
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5);
  return `PIPE-${code}-${cleanCity || "MAIN"}-01`;
}

function getStatusBadge(status) {
  if (status === "Possible Leak Detected") {
    return {
      cls: "bg-red-100 text-[#D00000] border border-red-200",
      label: "Possible Leakage (Alert)",
    };
  }
  if (status === "Minor Flow Difference") {
    return {
      cls: "bg-orange-100 text-[#E85D04] border border-orange-200",
      label: "Abnormal Flow (Minor)",
    };
  }
  if (status === "Check Meter Readings") {
    return {
      cls: "bg-orange-100 text-[#E85D04] border border-orange-200",
      label: "Abnormal Meter Reading",
    };
  }
  return {
    cls: "bg-[#D8F3DC] text-[#1B4332] border border-[#B7E4C7]",
    label: "Normal Pipeline",
  };
}

export default function LeakageDetection({
  summary,
  readings = [],
  onDataUpdated,
  theme = "agritech",
}) {
  const [regions, setRegions] = useState(ALL_STATES);
  const [selectedState, setSelectedState] = useState("Rajasthan");
  const [cityInput, setCityInput] = useState("Jaipur");
  const [statusMsg, setStatusMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const [tableStateFilter, setTableStateFilter] = useState("ALL");
  const [citySearch, setCitySearch] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/api/regions`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.regions?.length) {
          setRegions(data.regions);
        }
      })
      .catch(() => {});
  }, []);

  function handlePickState(newState) {
    setSelectedState(newState);
    const defaultCity = STATE_DEFAULTS[newState]?.[0] || "";
    setCityInput(defaultCity);
  }

  function handleMapClick(stateName) {
    handlePickState(stateName);
    setTableStateFilter(stateName);
    setCitySearch("");
  }

  async function handleAutoMonitorLocation(e) {
    e.preventDefault();
    const cleanCity = cityInput.trim();
    if (!cleanCity) return;

    setBusy(true);
    setStatusMsg(null);

    try {
      const existing = readings.find(
        (r) =>
          r.state.toLowerCase() === selectedState.toLowerCase() &&
          r.city.toLowerCase() === cleanCity.toLowerCase()
      );

      const pipelineId =
        existing?.pipeline_id || buildAutoPipelineId(selectedState, cleanCity);

      if (!existing) {
        try {
          await registerPipeline({
            pipeline_id: pipelineId,
            state: selectedState,
            district: cleanCity,
            city: cleanCity,
          });
        } catch (err) {
          if (!String(err.message).toLowerCase().includes("already exists")) {
            throw err;
          }
        }
      }

      const result = await submitReading({
        pipeline_id: pipelineId,
        inlet_flow: 42,
        outlet_flow: 42,
        pressure_bar: 3.2,
        source: "sensor",
      });

      setTableStateFilter(selectedState);
      setCitySearch(cleanCity);
      setStatusMsg({
        type: "success",
        text: `Auto-connected ${pipelineId} in ${cleanCity}, ${selectedState} — Status: ${result.status}.`,
      });
      onDataUpdated();
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickSimulate(row, makeLeak) {
    setBusy(true);
    setStatusMsg(null);
    try {
      const result = await submitReading({
        pipeline_id: row.pipeline_id,
        inlet_flow: 42,
        outlet_flow: makeLeak ? 24 : 42,
        pressure_bar: makeLeak ? 1.8 : 3.2,
        source: "simulated",
      });
      setStatusMsg({
        type: makeLeak ? "error" : "success",
        text: `${row.pipeline_id} (${row.city}, ${row.state}) updated: ${result.status} (${result.readings.loss_percentage}% loss).`,
      });
      onDataUpdated();
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSeedIndiaData() {
    setBusy(true);
    setStatusMsg(null);
    try {
      for (const item of DEMO_STATES_SAMPLE) {
        const [cty] = STATE_DEFAULTS[item.state];
        const pid = buildAutoPipelineId(item.state, cty);
        try {
          await registerPipeline({
            pipeline_id: pid,
            state: item.state,
            district: cty,
            city: cty,
          });
        } catch (err) {
          if (!String(err.message).toLowerCase().includes("already exists")) {
            throw err;
          }
        }
        await submitReading({
          pipeline_id: pid,
          inlet_flow: item.inlet,
          outlet_flow: item.outlet,
          pressure_bar: 3.2,
          source: "simulated",
        });
      }
      setTableStateFilter("ALL");
      setCitySearch("");
      setStatusMsg({
        type: "success",
        text: "Loaded live pipelines for 10 Indian states!",
      });
      onDataUpdated();
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleClearAllData() {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/reset`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to clear database");
      setTableStateFilter("ALL");
      setCitySearch("");
      setStatusMsg({
        type: "success",
        text: "All readings and pipelines cleared!",
      });
      onDataUpdated();
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  const filteredReadings = readings.filter((r) => {
    const matchesState =
      tableStateFilter === "ALL" || r.state === tableStateFilter;
    const matchesCity =
      !citySearch.trim() ||
      `${r.city} ${r.district}`
        .toLowerCase()
        .includes(citySearch.trim().toLowerCase());
    return matchesState && matchesCity;
  });

  const normalCount = filteredReadings.filter(
    (r) => r.status === "Normal Flow"
  ).length;
  const leakCount = filteredReadings.filter(
    (r) => r.status === "Possible Leak Detected"
  ).length;
  const abnormalCount = filteredReadings.filter(
    (r) =>
      r.status === "Minor Flow Difference" || r.status === "Check Meter Readings"
  ).length;

  const overallAlert =
    leakCount > 0
      ? {
          title: "ALERT: Possible Leakage Detected",
          cls: "bg-red-50 border-red-300 text-[#D00000]",
          icon: AlertOctagon,
        }
      : abnormalCount > 0
      ? {
          title: "WARNING: Abnormal Water Flow",
          cls: "bg-orange-50 border-orange-300 text-[#E85D04]",
          icon: AlertTriangle,
        }
      : {
          title: "ALL CLEAR: Normal Pipeline Operation",
          cls: "bg-[#F1F8F3] border-[#B7E4C7] text-[#1B4332]",
          icon: CheckCircle2,
        };

  const AlertIcon = overallAlert.icon;
  const activeMapState =
    tableStateFilter !== "ALL" ? tableStateFilter : selectedState;

  return (
    <section className="bg-white rounded-2xl border border-[#D8E2DC] shadow-xs p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-[#1B4332]">
            Leakage Detection &amp; Indian Pipeline Monitor
          </h2>
          <p className="text-xs text-slate-500">
            Click any state on the India map or enter a State &amp; City below
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSeedIndiaData}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#D8F3DC] hover:bg-[#B7E4C7] text-[#1B4332] transition cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            Load 10 Indian States
          </button>

          <button
            type="button"
            onClick={handleClearAllData}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-[#D00000] border border-red-200 transition cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Data
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5">
          <IndiaMap
            readings={readings}
            selectedState={activeMapState}
            onSelectState={handleMapClick}
            theme={theme}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          <form
            onSubmit={handleAutoMonitorLocation}
            className="p-4 rounded-xl bg-[#F6F8F5] border border-[#D8E2DC]"
          >
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  1. Pick Indian State / UT
                </label>
                <select
                  value={selectedState}
                  onChange={(e) => handlePickState(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-[#1B4332]"
                >
                  {regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  2. Enter City
                </label>
                <input
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="e.g. Jaipur, Kochi, Nashik..."
                  required
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1B4332] hover:bg-[#2D6A4F] text-white cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {busy ? "Connecting..." : "Monitor State & City"}
              </button>
            </div>

            {statusMsg && (
              <p
                className={`mt-2.5 text-xs font-medium ${
                  statusMsg.type === "error"
                    ? "text-[#D00000]"
                    : "text-[#1B4332]"
                }`}
              >
                {statusMsg.text}
              </p>
            )}
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#F6FBF7] border border-[#D8E2DC]">
              <p className="text-[11px] font-medium text-slate-500">Normal</p>
              <p className="mt-1 text-lg font-bold text-[#1B4332]">
                {normalCount}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-red-50/70 border border-red-200">
              <p className="text-[11px] font-medium text-[#D00000]">
                Leakage
              </p>
              <p className="mt-1 text-lg font-bold text-[#D00000]">
                {leakCount}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200">
              <p className="text-[11px] font-medium text-[#E85D04]">
                Abnormal
              </p>
              <p className="mt-1 text-lg font-bold text-[#E85D04]">
                {abnormalCount}
              </p>
            </div>

            <div
              className={`p-3 rounded-xl border flex items-center gap-2 ${overallAlert.cls}`}
            >
              <AlertIcon className="w-4 h-4 shrink-0" />
              <p className="text-[11px] font-bold leading-tight">
                {overallAlert.title}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={tableStateFilter}
              onChange={(e) => setTableStateFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-[#F6F8F5] font-medium text-[#1B4332]"
            >
              <option value="ALL">All States &amp; UTs (India)</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[160px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Filter by city..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-[#F6F8F5] focus:bg-white focus:outline-none focus:border-[#2D6A4F]"
              />
            </div>

            {(tableStateFilter !== "ALL" || citySearch) && (
              <button
                type="button"
                onClick={() => {
                  setTableStateFilter("ALL");
                  setCitySearch("");
                }}
                className="text-xs font-semibold text-[#2D6A4F] hover:underline cursor-pointer"
              >
                Show All India
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-3">Pipeline</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3">In/Out</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Demo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredReadings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-slate-400 text-xs"
                    >
                      Click any state on the India map, enter a city above, or
                      click &quot;Load 10 Indian States&quot;!
                    </td>
                  </tr>
                ) : (
                  filteredReadings.slice(0, 12).map((row) => {
                    const badge = getStatusBadge(row.status);
                    const isLeak = row.status === "Possible Leak Detected";
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-semibold text-[#1B4332] text-xs">
                          <span className="inline-flex items-center gap-1">
                            <Activity className="w-3.5 h-3.5 text-[#40916C]" />
                            {row.pipeline_id}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600 text-xs">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {row.city}, {row.state}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700 tabular-nums text-xs font-medium">
                          {row.inlet_flow}/{row.outlet_flow}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleQuickSimulate(row, !isLeak)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              isLeak
                                ? "bg-[#D8F3DC] text-[#1B4332] hover:bg-[#B7E4C7]"
                                : "bg-red-100 text-[#D00000] hover:bg-red-200"
                            }`}
                          >
                            <Zap className="w-3 h-3" />
                            {isLeak ? "Fix" : "Leak"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-4 text-xs text-slate-500">
        <span>
          Registered Pipelines:{" "}
          <strong className="text-[#1B4332]">
            {summary?.registered_pipelines ?? 0}
          </strong>
        </span>
        <span>
          Total Readings:{" "}
          <strong className="text-[#1B4332]">
            {summary?.total_readings ?? 0}
          </strong>
        </span>
        <span>
          Cumulative Loss:{" "}
          <strong className="text-[#D00000]">
            {summary?.cumulative_positive_flow_difference_litres_per_minute ?? 0}{" "}
            L/min
          </strong>
        </span>
      </div>
    </section>
  );
}