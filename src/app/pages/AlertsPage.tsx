import { useState, useMemo } from "react";
import { useSW } from "../context/SpaceWeatherContext";
import { type AlertEvent, type AlertSeverity, type AlertType } from "../hooks/useSpaceWeather";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import {
  Bell, Zap, Globe, Radio, Wind, Satellite, AlertTriangle,
  CheckCircle2, Clock, Filter, Search, X, ChevronDown, ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// ── style maps ──────────────────────────────────────────────────────────────

const SEV_STYLE: Record<AlertSeverity, { color: string; bg: string; border: string; label: string }> = {
  CRITICAL: { color: "#ef4444", bg: "#ef444418", border: "#ef444440", label: "CRITICAL" },
  ALERT:    { color: "#f97316", bg: "#f9731618", border: "#f9731640", label: "ALERT"    },
  WARNING:  { color: "#f59e0b", bg: "#f59e0b14", border: "#f59e0b35", label: "WARNING"  },
  WATCH:    { color: "#eab308", bg: "#eab30814", border: "#eab30830", label: "WATCH"    },
  INFO:     { color: "#3b82f6", bg: "#3b82f614", border: "#3b82f630", label: "INFO"     },
};

const TYPE_META: Record<AlertType, { icon: React.ElementType; label: string; color: string }> = {
  SOLAR_FLARE:    { icon: Zap,           label: "Solar Flare",     color: "#f59e0b" },
  GEOMAGNETIC:    { icon: Globe,         label: "Geomagnetic",     color: "#a78bfa" },
  RADIATION:      { icon: Radio,         label: "Radiation",       color: "#f97316" },
  RADIO_BLACKOUT: { icon: Radio,         label: "Radio Blackout",  color: "#ef4444" },
  CME:            { icon: Wind,          label: "CME",             color: "#22d3ee" },
  SOLAR_WIND:     { icon: Satellite,     label: "Solar Wind",      color: "#22c55e" },
};

// ── helpers ──────────────────────────────────────────────────────────────────

function relTime(ms: number): string {
  const s = Math.floor((Date.now() - ms) / 1000);
  if (s < 60)  return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function absTime(ms: number): string {
  return new Date(ms).toLocaleString([], {
    month: "short", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

// ── sub-components ───────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, color, icon: Icon,
}: { label: string; value: string | number; sub?: string; color: string; icon: React.ElementType }) {
  return (
    <div
      className="rounded-xl border px-4 py-4 flex items-center gap-3"
      style={{ background: "rgba(15,23,42,0.65)", borderColor: color + "28" }}
    >
      <div className="p-2 rounded-lg shrink-0" style={{ background: color + "18" }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">{label}</p>
        <p className="text-xl font-bold font-mono tabular-nums" style={{ color }}>{value}</p>
        {sub && <p className="text-[9px] text-slate-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function AlertRow({ alert, onResolve }: { alert: AlertEvent; onResolve: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const sev  = SEV_STYLE[alert.severity];
  const meta = TYPE_META[alert.type];
  const TypeIcon = meta.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, overflow: "hidden" }}
      className="rounded-xl border overflow-hidden"
      style={{
        background: alert.resolved ? "rgba(10,16,28,0.5)" : sev.bg,
        borderColor: alert.resolved ? "#1e293b" : sev.border,
        opacity: alert.resolved ? 0.6 : 1,
      }}
    >
      {/* Row header */}
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none"
        onClick={() => setExpanded(e => !e)}
      >
        {/* Severity + pulse */}
        <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-lg" style={{ background: sev.color + "20" }}>
          {!alert.resolved && (alert.severity === "CRITICAL" || alert.severity === "ALERT") ? (
            <span className="relative flex w-2.5 h-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: sev.color }} />
              <span className="relative inline-flex rounded-full w-2.5 h-2.5" style={{ background: sev.color }} />
            </span>
          ) : (
            <div className="w-2 h-2 rounded-full" style={{ background: alert.resolved ? "#334155" : sev.color }} />
          )}
        </div>

        {/* Type icon */}
        <div className="shrink-0 p-1.5 rounded-lg" style={{ background: meta.color + "15" }}>
          <TypeIcon className="w-3.5 h-3.5" style={{ color: meta.color }} />
        </div>

        {/* Title + badges */}
        <div className="flex-grow min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded border"
              style={{ color: sev.color, borderColor: sev.border, background: sev.bg }}
            >{sev.label}</span>
            <span className="text-[9px] text-slate-500 font-bold">{meta.label}</span>
            {alert.region && (
              <span className="text-[9px] font-mono font-bold text-cyan-400">{alert.region}</span>
            )}
            {alert.flareClass && (
              <span className="text-[9px] font-bold text-amber-400">{alert.flareClass}-Class</span>
            )}
            {alert.resolved && (
              <span className="text-[9px] font-bold text-green-500 flex items-center gap-0.5">
                <CheckCircle2 className="w-2.5 h-2.5" /> Resolved
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-slate-200 mt-0.5 truncate">{alert.title}</p>
        </div>

        {/* Time */}
        <div className="shrink-0 text-right hidden sm:block">
          <p className="text-[10px] font-mono text-slate-400">{relTime(alert.time)}</p>
          <p className="text-[9px] text-slate-600 font-mono">{absTime(alert.time)}</p>
        </div>

        {/* Expand chevron */}
        <div className="shrink-0 text-slate-600 ml-1">
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </div>
      </div>

      {/* Expanded body */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div
              className="px-4 pb-4 pt-1 border-t space-y-3"
              style={{ borderColor: sev.border + "60" }}
            >
              <p className="text-xs text-slate-300 leading-relaxed">{alert.message}</p>

              <div className="flex flex-wrap gap-x-6 gap-y-1 text-[10px]">
                <div><span className="text-slate-500">Issued: </span><span className="font-mono text-slate-300">{absTime(alert.time)}</span></div>
                {alert.resolvedAt && <div><span className="text-slate-500">Resolved: </span><span className="font-mono text-green-400">{absTime(alert.resolvedAt)}</span></div>}
                {alert.kp !== undefined && <div><span className="text-slate-500">Kp: </span><span className="font-mono font-bold" style={{ color: "#a78bfa" }}>{alert.kp}</span></div>}
                <div><span className="text-slate-500">ID: </span><span className="font-mono text-slate-500">{alert.id}</span></div>
              </div>

              {!alert.resolved && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={e => { e.stopPropagation(); onResolve(alert.id); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all hover:bg-green-500/15"
                    style={{ color: "#22c55e", borderColor: "#22c55e30", background: "#22c55e0a" }}
                  >
                    <CheckCircle2 className="w-3 h-3" /> Mark Resolved
                  </button>
                  <span className="text-[9px] text-slate-600">Alert will remain in history after resolution.</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── main page ────────────────────────────────────────────────────────────────

const ALL_SEVERITIES: AlertSeverity[] = ["CRITICAL", "ALERT", "WARNING", "WATCH", "INFO"];
const ALL_TYPES: AlertType[] = ["SOLAR_FLARE", "GEOMAGNETIC", "RADIATION", "RADIO_BLACKOUT", "CME", "SOLAR_WIND"];

export function AlertsPage() {
  const { alertHistory, resolveAlert } = useSW();

  const [search,     setSearch]     = useState("");
  const [sevFilter,  setSevFilter]  = useState<Set<AlertSeverity>>(new Set(ALL_SEVERITIES));
  const [typeFilter, setTypeFilter] = useState<Set<AlertType>>(new Set(ALL_TYPES));
  const [status,     setStatus]     = useState<"all" | "active" | "resolved">("all");

  const toggleSev  = (s: AlertSeverity) => setSevFilter(p => { const n = new Set(p); n.has(s) ? n.delete(s) : n.add(s); return n; });
  const toggleType = (t: AlertType)     => setTypeFilter(p => { const n = new Set(p); n.has(t) ? n.delete(t) : n.add(t); return n; });

  // Frequency chart: 24 hourly buckets
  const freqData = useMemo(() => {
    const now = Date.now();
    return Array.from({ length: 24 }, (_, i) => {
      const bucketStart = now - (23 - i) * 3600000;
      const bucketEnd   = bucketStart + 3600000;
      const bucket = alertHistory.filter(a => a.time >= bucketStart && a.time < bucketEnd);
      return {
        hour: new Date(bucketStart).getHours().toString().padStart(2, "0") + "h",
        critical: bucket.filter(a => a.severity === "CRITICAL").length,
        alert:    bucket.filter(a => a.severity === "ALERT").length,
        warning:  bucket.filter(a => a.severity === "WARNING" || a.severity === "WATCH").length,
        info:     bucket.filter(a => a.severity === "INFO").length,
      };
    });
  }, [alertHistory]);

  const filtered = useMemo(() => {
    return alertHistory
      .filter(a => sevFilter.has(a.severity))
      .filter(a => typeFilter.has(a.type))
      .filter(a => status === "all" ? true : status === "active" ? !a.resolved : a.resolved)
      .filter(a => !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.message.toLowerCase().includes(search.toLowerCase()) || (a.region ?? "").toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => b.time - a.time);
  }, [alertHistory, sevFilter, typeFilter, status, search]);

  const activeAlerts   = alertHistory.filter(a => !a.resolved);
  const criticalActive = activeAlerts.filter(a => a.severity === "CRITICAL" || a.severity === "ALERT");
  const totalResolved  = alertHistory.filter(a => a.resolved).length;

  return (
    <div className="p-5 space-y-5 max-w-[1700px] mx-auto">

      {/* Title */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="w-5 h-5 text-cyan-400" />
          <h1 className="text-sm font-bold uppercase tracking-widest text-slate-400">Alert Center</h1>
          {activeAlerts.length > 0 && (
            <span
              className="text-[9px] font-bold px-2 py-0.5 rounded-full border animate-pulse"
              style={{ color: "#ef4444", borderColor: "#ef444440", background: "#ef444415" }}
            >
              {activeAlerts.length} ACTIVE
            </span>
          )}
        </div>
        <div className="text-[10px] font-mono text-slate-600 flex items-center gap-1.5">
          <Clock className="w-3 h-3" />
          {alertHistory.length} total events logged
        </div>
      </div>

      {/* Active critical banner */}
      <AnimatePresence>
        {criticalActive.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-xl border px-5 py-4"
            style={{ background: "rgba(239,68,68,0.08)", borderColor: "rgba(239,68,68,0.35)" }}
          >
            <div className="flex items-center gap-3 flex-wrap">
              <span className="relative flex w-3 h-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-50" />
                <span className="relative inline-flex rounded-full w-3 h-3 bg-red-500" />
              </span>
              <span className="text-sm font-bold text-red-400 uppercase tracking-wider">
                {criticalActive.length} Active Critical / Alert-Level Event{criticalActive.length !== 1 ? "s" : ""}
              </span>
              <div className="flex flex-wrap gap-2 ml-2">
                {criticalActive.slice(0, 3).map(a => (
                  <span key={a.id} className="text-[10px] font-bold text-red-300 bg-red-500/15 border border-red-500/25 px-2 py-0.5 rounded-full">
                    {a.title}
                  </span>
                ))}
                {criticalActive.length > 3 && (
                  <span className="text-[10px] text-red-400">+{criticalActive.length - 3} more</span>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Alerts"     value={alertHistory.length}   color="#22d3ee" icon={Bell}          sub="all time" />
        <StatCard label="Active (unresolved)" value={activeAlerts.length} color="#ef4444" icon={AlertTriangle} sub="require attention" />
        <StatCard label="Critical / Alert" value={criticalActive.length} color="#f97316" icon={Zap}           sub="highest severity" />
        <StatCard label="Resolved"         value={totalResolved}         color="#22c55e" icon={CheckCircle2}  sub="closed out" />
      </div>

      {/* Frequency chart */}
      <div
        className="rounded-xl border p-4"
        style={{ background: "rgba(15,23,42,0.65)", borderColor: "#ffffff0d" }}
      >
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">
          Alert Frequency — Last 24 Hours
        </p>
        <div className="h-[140px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={freqData} margin={{ top: 2, right: 8, left: 0, bottom: 0 }} barSize={12}>
              <CartesianGrid strokeDasharray="2 4" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="hour" fontSize={8} stroke="#334155" tick={{ fill: "#475569" }} tickLine={false} interval={3} />
              <YAxis allowDecimals={false} fontSize={8} stroke="#334155" tick={{ fill: "#475569" }} tickLine={false} width={16} />
              <Tooltip
                contentStyle={{ background: "#0f172a", border: "1px solid #ef444430", fontSize: "10px", borderRadius: 6 }}
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
              />
              <Bar dataKey="critical" stackId="a" fill="#ef4444" fillOpacity={0.8} name="Critical" radius={[0,0,0,0]} />
              <Bar dataKey="alert"    stackId="a" fill="#f97316" fillOpacity={0.8} name="Alert"    />
              <Bar dataKey="warning"  stackId="a" fill="#f59e0b" fillOpacity={0.8} name="Warning"  />
              <Bar dataKey="info"     stackId="a" fill="#3b82f6" fillOpacity={0.7} name="Info"     radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 mt-2 text-[9px] font-mono flex-wrap">
          {[["Critical","#ef4444"],["Alert","#f97316"],["Warning/Watch","#f59e0b"],["Info","#3b82f6"]].map(([l,c]) => (
            <span key={l} style={{ color: c }}>■ {l}</span>
          ))}
        </div>
      </div>

      {/* Filter controls */}
      <div
        className="rounded-xl border px-4 py-3 space-y-3"
        style={{ background: "rgba(15,23,42,0.55)", borderColor: "#ffffff0d" }}
      >
        {/* Row 1: search + status toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
            <input
              type="text"
              placeholder="Search title, message, region…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="border rounded-lg py-1.5 pl-8 pr-3 text-xs w-60 focus:outline-none transition-colors"
              style={{ background: "rgba(255,255,255,0.04)", borderColor: "#ffffff14", color: "#94a3b8" }}
            />
          </div>

          {/* Status tabs */}
          <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "#1e293b" }}>
            {(["all", "active", "resolved"] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className="px-3 py-1.5 text-[10px] font-bold uppercase transition-all"
                style={{
                  background: status === s ? "#22d3ee20" : "transparent",
                  color: status === s ? "#22d3ee" : "#475569",
                  borderRight: s !== "resolved" ? "1px solid #1e293b" : "none",
                }}
              >{s}</button>
            ))}
          </div>

          <div className="ml-auto text-[10px] text-slate-500">
            {filtered.length} of {alertHistory.length} shown
          </div>
        </div>

        {/* Row 2: severity pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[9px] font-bold text-slate-600 mr-1 flex items-center gap-1"><Filter className="w-3 h-3" /> Severity:</span>
          {ALL_SEVERITIES.map(s => {
            const st = SEV_STYLE[s];
            return (
              <button key={s} onClick={() => toggleSev(s)}
                className="px-2 py-0.5 rounded text-[9px] font-bold border transition-all"
                style={{ color: sevFilter.has(s) ? st.color : "#334155", background: sevFilter.has(s) ? st.bg : "transparent", borderColor: sevFilter.has(s) ? st.border : "#1e293b" }}
              >{st.label}</button>
            );
          })}
        </div>

        {/* Row 3: type pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[9px] font-bold text-slate-600 mr-1 flex items-center gap-1"><Filter className="w-3 h-3" /> Type:</span>
          {ALL_TYPES.map(t => {
            const m = TYPE_META[t];
            const Icon = m.icon;
            return (
              <button key={t} onClick={() => toggleType(t)}
                className="px-2 py-0.5 rounded text-[9px] font-bold border transition-all flex items-center gap-1"
                style={{ color: typeFilter.has(t) ? m.color : "#334155", background: typeFilter.has(t) ? m.color + "14" : "transparent", borderColor: typeFilter.has(t) ? m.color + "40" : "#1e293b" }}
              >
                <Icon className="w-2.5 h-2.5" /> {m.label}
              </button>
            );
          })}
          <button
            onClick={() => { setSevFilter(new Set(ALL_SEVERITIES)); setTypeFilter(new Set(ALL_TYPES)); setStatus("all"); setSearch(""); }}
            className="ml-auto px-2.5 py-0.5 rounded text-[9px] font-bold border transition-all text-slate-500 hover:text-slate-300"
            style={{ borderColor: "#1e293b" }}
          >
            <X className="w-3 h-3 inline mr-1" />Reset filters
          </button>
        </div>
      </div>

      {/* Alert timeline */}
      <div className="space-y-2 pb-4">
        <AnimatePresence initial={false}>
          {filtered.length === 0 && (
            <div className="text-center text-slate-600 py-14 text-sm rounded-xl border" style={{ borderColor: "#1e293b" }}>
              No alerts match the current filters.
            </div>
          )}
          {filtered.map(alert => (
            <AlertRow key={alert.id} alert={alert} onResolve={resolveAlert} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
