import { useEffect, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Waves,
  Clock,
  MapPin,
  Trash2,
  Search,
} from "lucide-react";
import IndiaMap from "./IndiaMap";

const STATE_CITIES = {
  "Andhra Pradesh": "Visakhapatnam",
  "Arunachal Pradesh": "Itanagar",
  Assam: "Guwahati",
  Bihar: "Patna",
  Chhattisgarh: "Raipur",
  Goa: "Panaji",
  Gujarat: "Surat",
  Haryana: "Karnal",
  "Himachal Pradesh": "Shimla",
  Jharkhand: "Ranchi",
  Karnataka: "Bengaluru",
  Kerala: "Kochi",
  "Madhya Pradesh": "Indore",
  Maharashtra: "Nashik",
  Manipur: "Imphal",
  Meghalaya: "Shillong",
  Mizoram: "Aizawl",
  Nagaland: "Kohima",
  Odisha: "Cuttack",
  Punjab: "Ludhiana",
  Rajasthan: "Jaipur",
  Sikkim: "Gangtok",
  "Tamil Nadu": "Coimbatore",
  Telangana: "Hyderabad",
  Tripura: "Agartala",
  "Uttar Pradesh": "Lucknow",
  Uttarakhand: "Dehradun",
  "West Bengal": "Kolkata",
  "Andaman and Nicobar Islands": "Port Blair",
  Chandigarh: "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu": "Daman",
  Delhi: "New Delhi",
  "Jammu and Kashmir": "Srinagar",
  Ladakh: "Leh",
  Lakshadweep: "Kavaratti",
  Puducherry: "Puducherry",
};

const ALL_STATES = Object.keys(STATE_CITIES);
const STORAGE_KEY = "aquaguard-searched-states";

export default function LeakageDetection({
  alerts = [],
  waterFlow = 0,
  leakFlowThreshold = 20,
  theme = "agritech",
}) {
  const [selectedState, setSelectedState] = useState("Maharashtra");
  const [cityInput, setCityInput] = useState("Nashik");
  const [cityFilter, setCityFilter] = useState("");
  const [stateRecords, setStateRecords] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });

  const liveCritical = alerts.filter(
    (a) => String(a.level || "").toLowerCase() === "critical"
  );
  const liveWarnings = alerts.filter(
    (a) => String(a.level || "").toLowerCase() === "warning"
  );
  const liveLatestAlert =
    alerts.length > 0
      ? alerts[0]?.id != null &&
        alerts[alerts.length - 1]?.id != null &&
        alerts[0].id < alerts[alerts.length - 1].id
        ? alerts[alerts.length - 1]
        : alerts[0]
      : null;

  const isFlowAbnormal = waterFlow > leakFlowThreshold;
  const hasLeak = liveCritical.length > 0;
  const hasWarning = liveWarnings.length > 0 || isFlowAbnormal;

  const statusCard = hasLeak
    ? {
        title: "CRITICAL: Possible Leakage Detected",
        cls: "bg-red-50 border-red-300 text-[#D00000]",
        icon: AlertOctagon,
        mapStatus: "Possible Leak Detected",
      }
    : hasWarning
    ? {
        title: "WARNING: Abnormal Water Flow",
        cls: "bg-orange-50 border-orange-300 text-[#E85D04]",
        icon: AlertTriangle,
        mapStatus: "Minor Flow Difference",
      }
    : {
        title: "NORMAL: Pipeline Flow Within Limit",
        cls: "bg-[#F1F8F3] border-[#B7E4C7] text-[#1B4332]",
        icon: CheckCircle2,
        mapStatus: "Normal Flow",
      };

  const StatusIcon = statusCard.icon;

  // Automatically keep the active State/City record updated live every cycle
  useEffect(() => {
    const cleanCity =
      cityInput.trim() || STATE_CITIES[selectedState] || "Main Zone";
    const updatedEntry = {
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      state: selectedState,
      city: cleanCity,
      waterFlow,
      criticalCount: liveCritical.length,
      warningCount: liveWarnings.length,
      status: statusCard.mapStatus,
    };

    setStateRecords((prev) => {
      const others = prev.filter(
        (r) =>
          !(
            r.state === selectedState &&
            r.city.toLowerCase() === cleanCity.toLowerCase()
          )
      );
      const next = [updatedEntry, ...others].slice(0, 36);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, [
    selectedState,
    cityInput,
    waterFlow,
    liveCritical.length,
    liveWarnings.length,
    statusCard.mapStatus,
  ]);

  function handleStateSelect(newState) {
    setSelectedState(newState);
    setCityInput(STATE_CITIES[newState] || "");
  }

  function handleClearRecords() {
    setStateRecords([]);
    localStorage.removeItem(STORAGE_KEY);
    setCityFilter("");
  }

  const matchingRecords = stateRecords.filter((r) => {
    if (!cityFilter.trim()) return true;
    return `${r.state} ${r.city}`
      .toLowerCase()
      .includes(cityFilter.trim().toLowerCase());
  });

  const mapReadings = [
    ...stateRecords.map((r) => ({ state: r.state, status: r.status })),
    { state: selectedState, status: statusCard.mapStatus },
  ];

  return (
    <section className="bg-white rounded-2xl border border-[#D8E2DC] shadow-xs p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-[#1B4332]">
            Leakage Detection &amp; Regional Monitor (India)
          </h2>
          <p className="text-xs text-slate-500">
            Live auto-updating from <code className="font-mono">:5001</code> •{" "}
            <strong className="text-[#1B4332]">
              {cityInput || "Main Zone"}, {selectedState}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClearRecords}
            disabled={stateRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 disabled:opacity-40 text-[#D00000] border border-red-200 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Data ({stateRecords.length})
          </button>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${statusCard.cls}`}
          >
            <StatusIcon className="w-4 h-4" />
            {statusCard.title}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5">
          <IndiaMap
            readings={mapReadings}
            selectedState={selectedState}
            onSelectState={handleStateSelect}
            theme={theme}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          {/* State + City Live Selector */}
          <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#D8E2DC] space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B4332]">
              <MapPin className="w-3.5 h-3.5" />
              Active Region (Auto-updates live every 3s — no clicks needed)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Indian State / UT
                </label>
                <select
                  value={selectedState}
                  onChange={(e) => handleStateSelect(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-[#1B4332]"
                >
                  {ALL_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  City / District
                </label>
                <input
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="Enter city or district..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Live Metrics (Always Live) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F6FBF7] border border-[#D8E2DC]">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Water Flow vs Threshold</span>
                <Waves className="w-4 h-4 text-[#1B4332]" />
              </div>
              <p className="mt-1.5 text-xl font-bold text-[#1B4332] tabular-nums">
                {waterFlow} / {leakFlowThreshold} L/min
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {isFlowAbnormal
                  ? "Exceeds leak flow threshold"
                  : "Within safe flow threshold"}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F6F8F5] border border-[#D8E2DC]">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                <span>Latest Alert</span>
              </div>
              {liveLatestAlert ? (
                <>
                  <p className="mt-1 text-xs font-bold text-[#1B4332] line-clamp-2">
                    {liveLatestAlert.message}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                    {liveLatestAlert.time ||
                      liveLatestAlert.timestamp ||
                      liveLatestAlert.created_at ||
                      "—"}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  No alerts recorded yet
                </p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200">
              <p className="text-xs font-medium text-[#D00000]">
                Critical Leaks (in DB)
              </p>
              <p className="mt-1 text-xl font-bold text-[#D00000]">
                {liveCritical.length}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200">
              <p className="text-xs font-medium text-[#E85D04]">
                Abnormal / Warnings (in DB)
              </p>
              <p className="mt-1 text-xl font-bold text-[#E85D04]">
                {liveWarnings.length}
              </p>
            </div>
          </div>

          {/* Auto-Saved Searched States Record */}
          <div className="p-3.5 rounded-xl border border-[#D8E2DC] bg-white space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#1B4332]">
                Monitored States &amp; Cities Log ({matchingRecords.length})
              </p>
              <div className="relative min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  placeholder="Search state or city..."
                  className="w-full pl-7 pr-2.5 py-1 text-xs rounded-lg border border-slate-300 bg-[#F6F8F5]"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[170px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-semibold uppercase text-slate-500">
                    <th className="py-1.5 pr-3">Last Sync</th>
                    <th className="py-1.5 pr-3">State / City</th>
                    <th className="py-1.5 pr-3">Flow</th>
                    <th className="py-1.5 pr-3">Leaks / Warn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matchingRecords.map((rec) => (
                    <tr
                      key={`${rec.state}-${rec.city}`}
                      onClick={() => {
                        setSelectedState(rec.state);
                        setCityInput(rec.city);
                      }}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-2 pr-3 tabular-nums text-slate-500">
                        {rec.time}
                      </td>
                      <td className="py-2 pr-3 font-semibold text-[#1B4332]">
                        {rec.city}, {rec.state}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {rec.waterFlow} L/min
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        <span className="text-[#D00000] font-bold">
                          {rec.criticalCount}
                        </span>{" "}
                        /{" "}
                        <span className="text-[#E85D04] font-bold">
                          {rec.warningCount}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}