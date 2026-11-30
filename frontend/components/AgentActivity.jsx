import {
  Bot,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Info,
} from "lucide-react";

const LEVEL_STYLES = {
  success: {
    icon: CheckCircle2,
    badge: "bg-[#D8F3DC] text-[#1B4332]",
    rowBg: "bg-[#F6FBF7] border-[#D8E2DC]",
  },
  warning: {
    icon: AlertTriangle,
    badge: "bg-orange-100 text-[#E85D04]",
    rowBg: "bg-orange-50/60 border-orange-200",
  },
  danger: {
    icon: ShieldAlert,
    badge: "bg-red-100 text-[#D00000]",
    rowBg: "bg-red-50/70 border-red-200",
  },
  info: {
    icon: Info,
    badge: "bg-slate-100 text-slate-700",
    rowBg: "bg-white border-slate-200",
  },
};

export default function AgentActivity({ logs, agentRunning }) {
  return (
    <div className="bg-white rounded-2xl border border-[#D8E2DC] shadow-xs p-5 flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#1B4332] text-[#D8F3DC]">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1B4332]">
              AI Agent Activity
            </h2>
            <p className="text-xs text-slate-500">
              Autonomous perception, reasoning &amp; irrigation decisions
            </p>
          </div>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
            agentRunning
              ? "bg-[#D8F3DC] text-[#1B4332]"
              : "bg-orange-100 text-[#E85D04]"
          }`}
        >
          {agentRunning ? "Reasoning Active" : "Paused"}
        </span>
      </div>

      <div className="mt-4 space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
        {logs.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-10">
            Waiting for AI agent activity...
          </p>
        ) : (
          logs.map((entry, idx) => {
            const style = LEVEL_STYLES[entry.level] || LEVEL_STYLES.info;
            const Icon = style.icon;

            return (
              <div
                key={entry.id || idx}
                className={`flex items-start gap-3 p-3 rounded-xl border transition ${style.rowBg}`}
              >
                <div className={`mt-0.5 p-1.5 rounded-lg ${style.badge}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#1B4332] tabular-nums">
                      {entry.time}
                    </span>
                    <span className="text-slate-300">—</span>
                    <p className="text-sm font-medium text-slate-800">
                      {entry.message}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}