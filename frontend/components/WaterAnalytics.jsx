import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { BarChart3, TrendingDown, History } from "lucide-react";

const CHART_PALETTES = {
  agritech: { primary: "#1B4332", secondary: "#52B788", areaFill: "#B7E4C7" },
  ocean: { primary: "#0C4A6E", secondary: "#06B6D4", areaFill: "#A5F3FC" },
  navy: { primary: "#0F172A", secondary: "#475569", areaFill: "#CBD5E1" },
};

export default function WaterAnalytics({ analytics, theme = "agritech" }) {
  const palette = CHART_PALETTES[theme] || CHART_PALETTES.agritech;

  const {
    dailyUsage = [],
    wastageReduction = [],
    irrigationHistory = [],
  } = analytics || {};

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#D8E2DC] shadow-xs p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-[#D8F3DC] text-[#1B4332]">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1B4332]">
                Daily Water Consumption &amp; Saved (L)
              </h3>
              <p className="text-xs text-slate-500">
                7-day comparison of water used vs. saved by AI
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="consumed"
                  name="Water Consumed (L)"
                  fill={palette.primary}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="saved"
                  name="Water Saved (L)"
                  fill={palette.secondary}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#D8E2DC] shadow-xs p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-[#D8F3DC] text-[#2D6A4F]">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1B4332]">
                Estimated Wastage Reduction (%)
              </h3>
              <p className="text-xs text-slate-500">
                Efficiency improvement from rain skipping &amp; leak detection
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={wastageReduction}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis unit="%" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="reductionPct"
                  name="Wastage Reduction (%)"
                  stroke={palette.primary}
                  fill={palette.areaFill}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#D8E2DC] shadow-xs p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-2 rounded-lg bg-[#F1F8F3] text-[#1B4332]">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#1B4332]">
              Recent Irrigation History
            </h3>
            <p className="text-xs text-slate-500">
              Schedule log across farm zones
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="py-2 pr-4">Time</th>
                <th className="py-2 pr-4">Zone</th>
                <th className="py-2 pr-4">Duration</th>
                <th className="py-2 pr-4">Volume</th>
                <th className="py-2 pr-4">Control Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {irrigationHistory.map((item, i) => (
                <tr key={i}>
                  <td className="py-2.5 pr-4 font-semibold text-[#1B4332]">
                    {item.time}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-700">{item.zone}</td>
                  <td className="py-2.5 pr-4 text-slate-600">
                    {item.duration}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-slate-800">
                    {item.volumeL} L
                  </td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        item.mode === "MANUAL"
                          ? "bg-orange-100 text-[#E85D04]"
                          : "bg-[#D8F3DC] text-[#1B4332]"
                      }`}
                    >
                      {item.mode}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}