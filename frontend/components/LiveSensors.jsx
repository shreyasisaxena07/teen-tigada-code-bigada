import {
  Droplets,
  Thermometer,
  CloudRain,
  Waves,
  Power,
  Radio,
} from "lucide-react";

export default function LiveSensors({ systemState, lastUpdated }) {
  const {
    soilMoisture,
    temperature,
    rainfallProbability,
    waterFlow,
    irrigationStatus,
  } = systemState;

  const rows = [
    {
      sensor: "Soil Moisture",
      reading: `${soilMoisture}%`,
      icon: Droplets,
      badge:
        soilMoisture < 30
          ? { text: "Dry", cls: "bg-orange-100 text-[#E85D04]" }
          : { text: "Optimal", cls: "bg-[#D8F3DC] text-[#1B4332]" },
      barPct: Math.min(100, Math.max(0, soilMoisture)),
      barColor: soilMoisture < 30 ? "bg-[#E85D04]" : "bg-[#2D6A4F]",
    },
    {
      sensor: "Temperature",
      reading: `${temperature}°C`,
      icon: Thermometer,
      badge:
        temperature > 35
          ? { text: "High Heat", cls: "bg-orange-100 text-[#E85D04]" }
          : { text: "Normal", cls: "bg-[#D8F3DC] text-[#1B4332]" },
      barPct: Math.min(100, Math.max(0, (temperature / 50) * 100)),
      barColor: temperature > 35 ? "bg-[#E85D04]" : "bg-[#40916C]",
    },
    {
      sensor: "Rainfall Probability",
      reading: `${rainfallProbability}%`,
      icon: CloudRain,
      badge:
        rainfallProbability >= 60
          ? { text: "Rain Likely", cls: "bg-[#D8F3DC] text-[#1B4332]" }
          : { text: "Clear", cls: "bg-slate-100 text-slate-600" },
      barPct: Math.min(100, Math.max(0, rainfallProbability)),
      barColor: "bg-[#40916C]",
    },
    {
      sensor: "Water Flow",
      reading: `${waterFlow} L/min`,
      icon: Waves,
      badge:
        waterFlow > 0
          ? { text: "Flowing", cls: "bg-[#D8F3DC] text-[#1B4332]" }
          : { text: "Idle", cls: "bg-slate-100 text-slate-600" },
      barPct: Math.min(100, Math.max(0, (waterFlow / 50) * 100)),
      barColor: "bg-[#1B4332]",
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-[#D8E2DC] shadow-xs p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-[#1B4332]">
              Live Sensor Monitoring
            </h2>
            <p className="text-xs text-slate-500">
              Auto-syncs with backend telemetry
              {lastUpdated ? ` • Updated ${lastUpdated}` : ""}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#D8F3DC] text-[#1B4332]">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            LIVE
          </span>
        </div>

        <div className="divide-y divide-slate-100 mt-2">
          {rows.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.sensor} className="py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-[#F1F8F3] text-[#1B4332]">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        {item.sensor}
                      </p>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${item.badge.cls}`}
                      >
                        {item.badge.text}
                      </span>
                    </div>
                  </div>

                  <p className="text-lg font-bold text-[#1B4332] tabular-nums">
                    {item.reading}
                  </p>
                </div>

                {/* Progress bar visual */}
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.barColor}`}
                    style={{ width: `${item.barPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Irrigation Status Footer Row */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-lg ${
              irrigationStatus === "ON"
                ? "bg-[#1B4332] text-white"
                : "bg-red-100 text-[#D00000]"
            }`}
          >
            <Power className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold text-slate-700">
            Irrigation Status
          </span>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide ${
            irrigationStatus === "ON"
              ? "bg-[#D8F3DC] text-[#1B4332]"
              : "bg-red-100 text-[#D00000]"
          }`}
        >
          {irrigationStatus}
        </span>
      </div>
    </div>
  );
}