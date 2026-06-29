import { useSW } from "../context/SpaceWeatherContext";
import { LightCurve } from "../components/LightCurve";
import { AnimatePresence, motion } from "motion/react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import { ArrowUp, ArrowDown, Minus, Radio, Zap, Activity } from "lucide-react";

type FlareClass = "A" | "B" | "C" | "M" | "X";

const CLS_COLOR: Record<FlareClass, string> = {
  A: "#94a3b8", B: "#3b82f6", C: "#22c55e", M: "#f59e0b", X: "#ef4444",
};
const CLS_LABEL: Record<FlareClass, string> = {
  A: "Very Low",  B: "Low", C: "Moderate", M: "Strong", X: "Extreme",
};
const CLS_DESC: Record<FlareClass, string> = {
  A: "Background solar activity. No significant events.",
  B: "Minor brightening. Low ionospheric effect.",
  C: "Small flare. Minor radio fade on sunlit hemisphere.",
  M: "Moderate flare. HF radio blackout R1–R2. Possible CME.",
  X: "Major flare. Wide HF blackout R3–R5. CME likely.",
};

function TrendArrow({ vals }: { vals: number[] }) {
  if (vals.length < 3) return <Minus className="w-3 h-3 text-slate-500" />;
  const diff = vals[vals.length - 1] - vals[vals.length - 4];
  const pct = Math.abs(diff) / (vals[vals.length - 4] || 1);
  if (pct < 0.02) return <Minus className="w-3 h-3 text-slate-500" />;
  return diff > 0
    ? <ArrowUp className="w-3 h-3 text-red-400" />
    : <ArrowDown className="w-3 h-3 text-green-400" />;
}

function KpiCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-xl border px-5 py-4 flex flex-col gap-1" style={{ background: "rgba(15,23,42,0.65)", borderColor: color ? color + "30" : "#ffffff0d" }}>
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</span>
      <span className="text-2xl font-bold font-mono tabular-nums" style={{ color: color ?? "#e2e8f0" }}>{value}</span>
      {sub && <span className="text-[10px] text-slate-600 font-mono">{sub}</span>}
    </div>
  );
}

export function ActivityPage() {
  const { data, currentClass, currentFlux, hardnessRatio, classTransitions } = useSW();

  const cls     = currentClass as FlareClass;
  const clsClr  = CLS_COLOR[cls];
  const fluxStr = currentFlux.toExponential(3);
  const hrStr   = hardnessRatio.toFixed(3);
  const fluxVals = data.map(d => d.solexs);

  // Hardness ratio series derived from live data
  const hrSeries = data.slice(-80).map(d => ({
    time: d.time,
    ratio: d.solexs > 0 ? +(d.helios / d.solexs).toFixed(4) : 0,
  }));
  const fmtTime = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className="p-5 space-y-5 max-w-[1700px] mx-auto">

      {/* Page title */}
      <div className="flex items-center gap-3 mb-1">
        <Activity className="w-5 h-5 text-cyan-400" />
        <h1 className="text-sm font-bold uppercase tracking-widest text-slate-400">Live Activity &amp; Nowcasting</h1>
        <span className="relative flex w-2 h-2 ml-1">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-50" />
          <span className="relative inline-flex rounded-full w-2 h-2 bg-cyan-400" />
        </span>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="GOES Class" value={cls} sub={CLS_LABEL[cls]} color={clsClr} />
        <KpiCard label="X-Ray Flux" value={fluxStr} sub="W/m² · SoLEXS 1–8 Å" color="#22d3ee" />
        <KpiCard label="Hardness Ratio" value={hrStr} sub={hardnessRatio > 0.6 ? "Thermal dominant" : "Non-thermal"} color={hardnessRatio > 0.6 ? "#f59e0b" : "#22d3ee"} />
        <KpiCard label="Transitions (session)" value={String(classTransitions.length)} sub="class-change events" />
      </div>

      {/* Main 2-column section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Nowcasting detail panel */}
        <div className="rounded-xl border p-5 flex flex-col gap-5" style={{ background: "rgba(15,23,42,0.65)", borderColor: clsClr + "25" }}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Flare Class Nowcasting</p>
              <div className="flex items-end gap-3">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={cls}
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 1.15, opacity: 0 }}
                    className="text-7xl font-black rounded-xl px-5 py-3 border-2 select-none"
                    style={{ color: clsClr, background: clsClr + "15", borderColor: clsClr + "40", boxShadow: `0 0 32px ${clsClr}22` }}
                  >
                    {cls}
                  </motion.div>
                </AnimatePresence>
                <div className="flex flex-col gap-1 mb-1">
                  <span className="text-xl font-mono font-bold text-slate-200">{fluxStr}</span>
                  <span className="text-[10px] text-slate-500">W/m² SoLEXS</span>
                  <div className="flex items-center gap-1 mt-1">
                    <TrendArrow vals={fluxVals} />
                    <span className="text-[10px] text-slate-500">Trend</span>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="px-3 py-1.5 rounded-lg text-[11px] font-bold border"
              style={{ color: clsClr, borderColor: clsClr + "40", background: clsClr + "12" }}
            >
              {CLS_LABEL[cls]}
            </div>
          </div>

          {/* Description */}
          <p className="text-[11px] text-slate-400 leading-relaxed border-l-2 pl-3" style={{ borderColor: clsClr + "60" }}>
            {CLS_DESC[cls]}
          </p>

          {/* GOES threshold scale */}
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600 mb-2">GOES X-Ray Class Scale</p>
            <div className="flex gap-1">
              {(["A","B","C","M","X"] as FlareClass[]).map(c => (
                <div
                  key={c}
                  className="flex-1 text-center py-2 rounded-lg text-sm font-black border transition-all duration-300"
                  style={{
                    color: CLS_COLOR[c],
                    background: c === cls ? CLS_COLOR[c] + "28" : CLS_COLOR[c] + "0e",
                    borderColor: c === cls ? CLS_COLOR[c] + "70" : CLS_COLOR[c] + "20",
                    transform: c === cls ? "scaleY(1.08)" : "none",
                    boxShadow: c === cls ? `0 0 14px ${CLS_COLOR[c]}28` : "none",
                  }}
                >
                  {c}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[8px] text-slate-600 font-mono mt-1 px-1">
              <span>&lt;10⁻⁸</span>
              <span>&lt;10⁻⁷</span>
              <span>&lt;10⁻⁶</span>
              <span>&lt;10⁻⁵</span>
              <span>≥10⁻⁴</span>
            </div>
          </div>

          {/* Transition log */}
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600 mb-2">Recent Class Transitions</p>
            <div className="space-y-1 max-h-36 overflow-y-auto pr-1" style={{ scrollbarWidth: "thin", scrollbarColor: "#1e293b transparent" }}>
              {classTransitions.length === 0 && (
                <p className="text-[10px] text-slate-600 italic">No transitions yet this session.</p>
              )}
              {classTransitions.map(t => (
                <div key={t.id} className="flex items-center gap-2 text-[10px] font-mono py-1 border-b" style={{ borderColor: "#ffffff06" }}>
                  <span className="text-slate-600">{fmtTime(t.time)}</span>
                  <span style={{ color: CLS_COLOR[t.fromClass] }}>{t.fromClass}</span>
                  <span className="text-slate-600">→</span>
                  <span className="font-bold" style={{ color: CLS_COLOR[t.toClass] }}>{t.toClass}</span>
                  <span className="ml-auto text-slate-500">{t.flux.toExponential(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Spectral / Hardness ratio panel */}
        <div className="rounded-xl border p-5 flex flex-col gap-5" style={{ background: "rgba(15,23,42,0.65)", borderColor: "#ffffff0d" }}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Spectral Hardness Indicator</p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Ratio H/S = HELIOS (0.5–4 Å) / SoLEXS (1–8 Å). Values &gt;0.6 suggest thermal bremsstrahlung dominance.
                Values &lt;0.35 indicate non-thermal (electron beam) origin.
              </p>
            </div>
          </div>

          {/* Gauge ring */}
          <div className="flex items-center gap-6">
            <div className="relative w-28 h-28 shrink-0">
              <svg className="w-full h-full" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="56" cy="56" r="46" fill="none" stroke="#1e293b" strokeWidth="7" />
                <motion.circle
                  cx="56" cy="56" r="46"
                  fill="none"
                  stroke={hardnessRatio > 0.6 ? "#f59e0b" : "#22d3ee"}
                  strokeWidth="7"
                  strokeLinecap="round"
                  animate={{ strokeDasharray: `${Math.min(hardnessRatio, 1) * 289} 289` }}
                  transition={{ duration: 0.5 }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold font-mono" style={{ color: hardnessRatio > 0.6 ? "#f59e0b" : "#22d3ee" }}>
                  {hrStr}
                </span>
                <span className="text-[9px] font-bold uppercase text-slate-500">H/S</span>
              </div>
            </div>

            <div className="flex-grow space-y-2.5">
              {[
                { label: "Non-thermal",  range: "< 0.35", active: hardnessRatio < 0.35,  color: "#22d3ee" },
                { label: "Mixed",        range: "0.35–0.6",active: hardnessRatio >= 0.35 && hardnessRatio <= 0.6, color: "#22c55e" },
                { label: "Thermal",      range: "0.6–0.8", active: hardnessRatio > 0.6 && hardnessRatio <= 0.8,  color: "#f59e0b" },
                { label: "False positive risk", range: "> 0.8", active: hardnessRatio > 0.8, color: "#ef4444" },
              ].map(row => (
                <div key={row.label} className="flex items-center gap-2 text-[10px]">
                  <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: row.active ? row.color : "#1e293b" }} />
                  <span style={{ color: row.active ? row.color : "#475569", fontWeight: row.active ? 700 : 400 }}>{row.label}</span>
                  <span className="ml-auto font-mono text-slate-600">{row.range}</span>
                </div>
              ))}
              {hardnessRatio > 0.7 && (
                <div className="text-[10px] text-amber-400 border border-amber-500/20 bg-amber-500/08 px-2 py-1 rounded-lg mt-1">
                  ⚠ Potential false positive — verify with LASCO imagery
                </div>
              )}
            </div>
          </div>

          {/* Hardness ratio time-series */}
          <div>
            <p className="text-[9px] font-bold uppercase text-slate-600 mb-2">H/S Ratio — 10 min trend</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={hrSeries} margin={{ top: 2, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="time" tickFormatter={fmtTime} fontSize={8} stroke="#334155" tick={{ fill: "#475569" }} minTickGap={60} tickLine={false} />
                  <YAxis domain={[0, 1]} fontSize={8} stroke="#334155" tick={{ fill: "#475569" }} tickLine={false} width={28} />
                  <Tooltip
                    contentStyle={{ background: "#0f172a", border: "1px solid #22d3ee30", fontSize: "10px", borderRadius: 6 }}
                    labelFormatter={fmtTime}
                    formatter={(v: number) => [v.toFixed(4), "H/S"]}
                  />
                  <ReferenceLine y={0.6} stroke="#f59e0b" strokeDasharray="4 3" strokeWidth={0.8} strokeOpacity={0.6} />
                  <ReferenceLine y={0.35} stroke="#22d3ee" strokeDasharray="4 3" strokeWidth={0.8} strokeOpacity={0.6} />
                  <Line type="monotone" dataKey="ratio" stroke="#a78bfa" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-4 mt-1 text-[9px] font-mono">
              <span style={{ color: "#22d3ee" }}>— Non-thermal threshold 0.35</span>
              <span style={{ color: "#f59e0b" }}>— Thermal threshold 0.60</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dual light curves */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-cyan-400" /> Dual-Channel X-Ray Light Curves
        </p>
        <LightCurve data={data} />
      </div>
    </div>
  );
}
