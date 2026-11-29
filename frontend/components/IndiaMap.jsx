import { useState } from "react";
import India from "@svg-maps/india";
import { MapPin } from "lucide-react";

const MAP_PALETTES = {
  agritech: { normal: "#40916C", selected: "#1B4332", empty: "#E3ECE5", ring: "#FFB703" },
  ocean: { normal: "#06B6D4", selected: "#0C4A6E", empty: "#E0F2FE", ring: "#0284C7" },
  navy: { normal: "#475569", selected: "#0F172A", empty: "#E2E8F0", ring: "#1E293B" },
};

function normalizeRegionName(name) {
  if (name === "Daman and Diu" || name === "Dadra and Nagar Haveli") {
    return "Dadra and Nagar Haveli and Daman and Diu";
  }
  if (name === "Orissa") return "Odisha";
  return name;
}

export default function IndiaMap({
  readings,
  selectedState,
  onSelectState,
  theme = "agritech",
}) {
  const [hoveredInfo, setHoveredInfo] = useState(null);
  const palette = MAP_PALETTES[theme] || MAP_PALETTES.agritech;

  const stateStatusMap = {};
  for (const r of readings) {
    const st = r.state;
    const prev = stateStatusMap[st];
    if (r.status === "Possible Leak Detected") {
      stateStatusMap[st] = "LEAK";
    } else if (
      (r.status === "Minor Flow Difference" ||
        r.status === "Check Meter Readings") &&
      prev !== "LEAK"
    ) {
      stateStatusMap[st] = "ABNORMAL";
    } else if (!prev) {
      stateStatusMap[st] = "NORMAL";
    }
  }

  function getFillColor(stateName, isSelected) {
    const st = stateStatusMap[stateName];
    if (st === "LEAK") return "#D00000";
    if (st === "ABNORMAL") return "#E85D04";
    if (st === "NORMAL") return palette.normal;
    if (isSelected) return palette.selected;
    return palette.empty;
  }

  function getStatusLabel(stateName) {
    const st = stateStatusMap[stateName];
    if (st === "LEAK") return "Possible Leak Detected";
    if (st === "ABNORMAL") return "Abnormal Water Flow";
    if (st === "NORMAL") return "Normal Pipeline";
    return "No readings yet (click to select)";
  }

  return (
    <div className="bg-[#F6F8F5] rounded-2xl border border-[#D8E2DC] p-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-[#1B4332]" />
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#1B4332]">
            Live India Coverage Map
          </h3>
        </div>
        {selectedState && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1B4332] text-white">
            {selectedState}
          </span>
        )}
      </div>

      {/* Hover / Selected Banner */}
      <div className="min-h-[28px] mb-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-between">
        {hoveredInfo ? (
          <>
            <strong className="text-[#1B4332]">{hoveredInfo.name}</strong>
            <span className="text-slate-600">{hoveredInfo.status}</span>
          </>
        ) : (
          <>
            <strong className="text-[#1B4332]">
              {selectedState || "India"}
            </strong>
            <span className="text-slate-500">
              {selectedState
                ? getStatusLabel(selectedState)
                : "Click any state to monitor"}
            </span>
          </>
        )}
      </div>

      {/* SVG Map of India */}
      <div className="w-full max-w-[340px] mx-auto my-1">
        <svg
          viewBox={India.viewBox}
          className="w-full h-auto drop-shadow-xs"
          xmlns="http://www.w3.org/2000/svg"
        >
          {India.locations.map((loc) => {
            const stateName = normalizeRegionName(loc.name);
            const isSelected =
              selectedState === stateName ||
              (selectedState === "Ladakh" && stateName === "Jammu and Kashmir");
            const fill = getFillColor(stateName, isSelected);

            return (
              <path
                key={loc.id}
                d={loc.path}
                fill={fill}
                stroke={isSelected ? palette.ring : "#FFFFFF"}
                strokeWidth={isSelected ? 2.4 : 0.9}
                className="cursor-pointer transition-all duration-200 hover:opacity-80"
                onMouseEnter={() =>
                  setHoveredInfo({
                    name: stateName,
                    status: getStatusLabel(stateName),
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
                onClick={() => onSelectState(stateName)}
              >
                <title>
                  {stateName}: {getStatusLabel(stateName)}
                </title>
              </path>
            );
          })}
        </svg>
      </div>

      {/* Color Legend */}
      <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap justify-center gap-3 text-[11px] font-medium text-slate-600">
        <span className="inline-flex items-center gap-1">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{
              backgroundColor: palette.selected,
              boxShadow: `0 0 0 2px ${palette.ring}`,
            }}
          />
          Selected
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: palette.normal }}
          />
          Normal
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E85D04]" />
          Abnormal
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D00000]" />
          Leak Alert
        </span>
      </div>
    </div>
  );
}