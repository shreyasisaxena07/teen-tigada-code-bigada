import {
  Droplets,
  Leaf,
  Gauge,
  Power,
  AlertTriangle,
} from "lucide-react";

export default function OverviewCards({ systemState, leakageSummary }) {
  const {
    totalWaterConsumed,
    estimatedWaterSaved,
    soilMoisture,
    irrigationStatus,
    mode,
  } = systemState;

  const abnormalities = leakageSummary?.possible_leak_alerts ?? 0;

  const cards = [
    {
      label: "Total Water Consumed",
      value: `${totalWaterConsumed.toLocaleString()} L`,
      subtext: "Cumulative farm usage",
      icon: Droplets,
      accent: "bg-[#D8F3DC] text-[#1B4332]",
      border: "border-[#D8E2DC]",
    },
    {
      label: "Estimated Water Saved",
      value: `${estimatedWaterSaved.toLocaleString()} L`,
      subtext: "AI rain & moisture optimization",
      icon: Leaf,
      accent: "bg-[#D8F3DC] text-[#2D6A4F]",
      border: "border-[#B7E4C7]",
      highlight: true,
    },
    {
      label: "Current Soil Moisture",
      value: `${soilMoisture}%`,
      subtext: soilMoisture < 30 ? "Low moisture — needs irrigation" : "Optimal root-zone range",
      icon: Gauge,
      accent:
        soilMoisture < 30
          ? "bg-orange-100 text-[#E85D04]"
          : "bg-[#D8F3DC] text-[#1B4332]",
      border: soilMoisture < 30 ? "border-orange-300" : "border-[#D8E2DC]",
    },
    {
      label: "Irrigation Status",
      value: irrigationStatus,
      subtext:
        mode === "EMERGENCY_STOP"
          ? "Locked by Emergency Stop"
          : `${mode} control active`,
      icon: Power,
      accent:
        mode === "EMERGENCY_STOP"
          ? "bg-red-100 text-[#D00000]"
          : irrigationStatus === "ON"
          ? "bg-[#1B4332] text-white"
          : "bg-slate-100 text-slate-600",
      border:
        mode === "EMERGENCY_STOP" ? "border-red-300" : "border-[#D8E2DC]",
    },
    {
      label: "Detected Abnormalities",
      value: abnormalities,
      subtext:
        abnormalities > 0
          ? "Possible leakage alerts in DB"
          : "All monitored pipelines normal",
      icon: AlertTriangle,
      accent:
        abnormalities > 0
          ? "bg-red-100 text-[#D00000]"
          : "bg-[#D8F3DC] text-[#2D6A4F]",
      border: abnormalities > 0 ? "border-red-300" : "border-[#D8E2DC]",
    },
  ];

  return (
    <section aria-label="Overview">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl p-4 border shadow-xs transition ${
                card.highlight ? "bg-[#F1F8F3]" : "bg-white"
              } ${card.border}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <div className={`p-2 rounded-xl ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-[#1B4332]">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.subtext}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}