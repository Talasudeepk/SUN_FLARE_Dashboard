import { useSW } from "../context/SpaceWeatherContext";
import { ForecastingPanel } from "../components/Forecasting";
import { ImpactPanel } from "../components/ImpactPanel";
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell,
} from "recharts";
import { Globe, Wind, Zap, Satellite, Radio } from "lucide-react";
import { motion } from "motion/react";

function kpColor(kp: number) {
  if (kp >= 7) return "#ef4444";
  if (kp >= 5) return "#f97316";
  if (kp >= 4) return "#f59e0b";
  if (kp >= 2) return "#22c55e";
  return "#22d3ee";
}
function kpLabel(kp: number) {
  if (kp >= 8) return "Extreme";
  if (kp >= 7) return "Severe";
  if (kp >= 6) return "Strong";
  if (kp >= 5) return "Moderate";
  if (kp >= 4) return "Active";
  if (kp >= 2) return "Unsettled";
  return "Quiet";
}

function KpiCard({ label, value, sub, color, icon: Icon }: { label: string; value: string; sub?: string; color: string; icon: React.ElementType }) {
  return (
    <div className="rounded-xl border px-4 py-4 flex items-center gap-4" style={{ background: "rgba(15,23,42,0.65)", borderColor: color + "28" }}>
      <div className="p-2.5 rounded-lg shrink-0" style={{ background: color + "18" }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">{label}</p>
        <p className="text-lg font-bold font-mono tabular-nums" style={{ color }}>{value}</p>
        {sub && <p className="text-[9px] text-slate-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function KpGauge({ kp }: { kp: number }) {
  const clr   = kpColor(kp);
  const angle = (kp / 9) * 180 - 90; // -90 = left, +90 = right
  const lbl   = kpLabel(kp);

  return (
    <div
      className="rounded-xl border p-5 flex flex-col items-center"
      style={{ background: "rgba(15,23,42,0.65)", borderColor: clr + "28" }}
    >
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-4">Kp Index</p>

      {/* Semi-circle gauge */}
      <div className="relative w-44 h-24 overflow-hidden">
        <svg viewBox="0 0 180 90" className="w-full h-full">
          {/* Track segments */}
          {[0,1,2,3,4,5,6,7,8].map(i => {
            const start = (i / 9) * Math.PI;
            const end   = ((i + 1) / 9) * Math.PI;
            const r = 70, cx = 90, cy = 90;
            const x1 = cx + r * Math.cos(Math.PI - start);
            const y1 = cy - r * Math.sin(Math.PI - start);
            const x2 = cx + r * Math.cos(Math.PI - end);
            const y2 = cy - r * Math.sin(Math.PI - end);
            const colors = ["#22d3ee","#22d3ee","#22c55e","#22c55e","#f59e0b","#f59e0b","#f97316","#ef4444","#ef4444"];
            return (
              <path
                key={i}
                d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
                fill="none"
                stroke={kp >= i ? colors[i] : "#1e293b"}
                strokeWidth="10"
                strokeLinecap="round"
              />
            );
          })}
          {/* Needle */}
          <line
            x1="90" y1="90"
            x2={90 + 55 * Math.cos(Math.PI - (kp / 9) * Math.PI)}
            y2={90 - 55 * Math.sin(Math.PI - (kp / 9) * Math.PI)}
            stroke={clr} strokeWidth="2.5" strokeLinecap="round"
          />
          <circle cx="90" cy="90" r="5" fill={clr} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <motion.span
            key={Math.floor(kp)}
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="text-3xl font-black font-mono tabular-nums"
            style={{ color: clr }}
          >{kp.toFixed(1)}</motion.span>
        </div>
      </div>

      <div
        className="mt-2 px-4 py-1 rounded-full text-[10px] font-bold border"
        style={{ color: clr, borderColor: clr + "40", background: clr + "14" }}
      >
        {lbl}
      </div>

      {/* Scale labels */}
      <div className="flex justify-between w-full mt-3 px-1 text-[8px] font-mono text-slate-600">
        <span>0</span><span>3</span><span>5</span><span>7</span><span>9</span>
      </div>
    </div>
  );
}

export function GlobalPage() {
  const { kpIndex, kpHistory, solarWindSpeed, solarWindDensity, bzComponent, protonFlux, solarWindHistory, cmeProbability } = useSW();

  const fmtTime = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // Bz series — color negative values red
  const bzSeries = solarWindHistory.slice(-60).map(d => ({
    time: d.time,
    bz: d.bz,
    speed: d.speed,
    density: d.density,
  }));

  return (
    <div className="p-5 space-y-5 max-w-[1700px] mx-auto">

      {/* Title */}
      <div className="flex items-center gap-3">
        <Globe className="w-5 h-5 text-cyan-400" />
        <h1 className="text-sm font-bold uppercase tracking-widest text-slate-400">Global Space Weather &amp; Forecasting</h1>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Solar Wind Speed" value={`${solarWindSpeed} km/s`} sub={solarWindSpeed > 600 ? "Fast stream" : "Nominal"} color="#22d3ee" icon={Wind} />
        <KpiCard label="Bz Component"     value={`${bzComponent > 0 ? "+" : ""}${bzComponent} nT`} sub={bzComponent < -10 ? "Strongly southward — storm risk" : "Nominal"} color={bzComponent < -5 ? "#ef4444" : "#22c55e"} icon={Zap} />
        <KpiCard label="Proton Flux"       value={`${protonFlux} pfu`}   sub={protonFlux > 10 ? "S1 Radiation storm" : "Background"} color={protonFlux > 10 ? "#f59e0b" : "#94a3b8"} icon={Radio} />
        <KpiCard label="CME Probability"   value={`${cmeProbability}%`}  sub="Next 24h estimate" color={cmeProbability > 60 ? "#ef4444" : cmeProbability > 35 ? "#f59e0b" : "#22c55e"} icon={Satellite} />
      </div>

      {/* Three-column: Forecasting | Kp Gauge | Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <ForecastingPanel />
        <KpGauge kp={kpIndex} />
        <ImpactPanel />
      </div>

      {/* Kp history chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border p-4" style={{ background: "rgba(15,23,42,0.65)", borderColor: "#ffffff0d" }}>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">Kp Index — 27h History (3h intervals)</p>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kpHistory} margin={{ top: 2, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="label" fontSize={9} stroke="#334155" tick={{ fill: "#475569" }} tickLine={false} />
                <YAxis domain={[0, 9]} ticks={[0,1,2,3,4,5,6,7,8,9]} fontSize={9} stroke="#334155" tick={{ fill: "#475569" }} tickLine={false} width={20} />
                <Tooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #22c55e30", fontSize: "10px", borderRadius: 6 }}
                  formatter={(v: number) => [v.toFixed(1), "Kp"]}
                />
                <ReferenceLine y={5} stroke="#f97316" strokeDasharray="4 3" strokeWidth={0.8} strokeOpacity={0.7} label={{ value: "G1", fill: "#f97316", fontSize: 8, position: "right" }} />
                <ReferenceLine y={7} stroke="#ef4444" strokeDasharray="4 3" strokeWidth={0.8} strokeOpacity={0.7} label={{ value: "G3", fill: "#ef4444", fontSize: 8, position: "right" }} />
                <Bar dataKey="kp" radius={[3,3,0,0]} maxBarSize={32}>
                  {kpHistory.map((entry, i) => (
                    <Cell key={i} fill={kpColor(entry.kp)} fillOpacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bz component chart */}
        <div className="rounded-xl border p-4" style={{ background: "rgba(15,23,42,0.65)", borderColor: "#ffffff0d" }}>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">IMF Bz Component — Southward = Storm Driver</p>
          <div className="h-[160px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bzSeries} margin={{ top: 2, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="bzGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="time" tickFormatter={fmtTime} fontSize={9} stroke="#334155" tick={{ fill: "#475569" }} minTickGap={50} tickLine={false} />
                <YAxis domain={[-30, 30]} ticks={[-30,-20,-10,0,10,20,30]} fontSize={9} stroke="#334155" tick={{ fill: "#475569" }} tickLine={false} width={28} />
                <Tooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #ef444430", fontSize: "10px", borderRadius: 6 }}
                  labelFormatter={fmtTime}
                  formatter={(v: number) => [`${v.toFixed(1)} nT`, "Bz"]}
                />
                <ReferenceLine y={0} stroke="#475569" strokeWidth={1} />
                <Area type="monotone" dataKey="bz" stroke="#ef4444" fill="url(#bzGrad)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[9px] text-slate-600 mt-2">Bz &lt; −10 nT sustained → G2+ geomagnetic storm</p>
        </div>
      </div>

      {/* Solar wind speed + density */}
      <div className="rounded-xl border p-4" style={{ background: "rgba(15,23,42,0.65)", borderColor: "#ffffff0d" }}>
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">Solar Wind Speed &amp; Density</p>
        <div className="h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={bzSeries} margin={{ top: 2, right: 40, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="time" tickFormatter={fmtTime} fontSize={9} stroke="#334155" tick={{ fill: "#475569" }} minTickGap={60} tickLine={false} />
              <YAxis yAxisId="speed" domain={[280, 800]} ticks={[300,400,500,600,700,800]} fontSize={9} stroke="#334155" tick={{ fill: "#22d3ee" }} tickLine={false} width={36} />
              <YAxis yAxisId="density" orientation="right" domain={[0, 30]} fontSize={9} stroke="#334155" tick={{ fill: "#f59e0b" }} tickLine={false} width={28} />
              <Tooltip
                contentStyle={{ background: "#0f172a", border: "1px solid #22d3ee30", fontSize: "10px", borderRadius: 6 }}
                labelFormatter={fmtTime}
              />
              <Line yAxisId="speed"   type="monotone" dataKey="speed"   stroke="#22d3ee" strokeWidth={1.5} dot={false} isAnimationActive={false} name="Speed (km/s)" />
              <Line yAxisId="density" type="monotone" dataKey="density" stroke="#f59e0b" strokeWidth={1.5} dot={false} isAnimationActive={false} name="Density (p/cm³)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-5 mt-2 text-[9px] font-mono">
          <span style={{ color: "#22d3ee" }}>— Speed (km/s) [left axis]</span>
          <span style={{ color: "#f59e0b" }}>— Density p/cm³ [right axis]</span>
        </div>
      </div>
    </div>
  );
}
