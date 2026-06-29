import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Timer, AlertTriangle, TrendingUp, RefreshCw, ChevronUp } from "lucide-react";

type RiskLevel = "Low" | "Moderate" | "High" | "Severe";

const RISK_STYLE: Record<RiskLevel, { color: string; bg: string; border: string }> = {
  Low:      { color: "#22c55e", bg: "rgba(34,197,94,0.1)",   border: "rgba(34,197,94,0.3)" },
  Moderate: { color: "#f59e0b", bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.3)" },
  High:     { color: "#f97316", bg: "rgba(249,115,22,0.1)", border: "rgba(249,115,22,0.3)" },
  Severe:   { color: "#ef4444", bg: "rgba(239,68,68,0.15)", border: "rgba(239,68,68,0.4)" },
};

function getRiskFromCountdown(secs: number): RiskLevel {
  if (secs > 2400) return "Low";
  if (secs > 1200) return "Moderate";
  if (secs > 300)  return "High";
  return "Severe";
}

function fmt(s: number) {
  const h = Math.floor(s / 3600).toString().padStart(2, "0");
  const m = Math.floor((s % 3600) / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${h}:${m}:${sec}`;
}

const INITIAL_COUNTDOWN = 42 * 60 + 15; // 42m15s

export function ForecastingPanel() {
  const [countdown, setCountdown] = useState(INITIAL_COUNTDOWN);
  const [confidence, setConfidence] = useState(84);
  const [probableClass, setProbableClass] = useState("M 2.4");
  const [running, setRunning] = useState(true);
  const [model, setModel] = useState("v4.2.0-beta");

  // Live countdown
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setCountdown(c => {
        if (c <= 0) return 0;
        const next = c - 1;
        // Slightly randomise confidence as countdown shrinks
        setConfidence(prev => {
          const delta = (Math.random() - 0.45) * 0.4;
          return Math.min(99, Math.max(50, +(prev + delta).toFixed(1)));
        });
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const risk = getRiskFromCountdown(countdown);
  const style = RISK_STYLE[risk];

  const handleRefresh = () => {
    setCountdown(INITIAL_COUNTDOWN);
    setConfidence(84);
    setProbableClass("M 2.4");
    setRunning(true);
  };

  const circumference = 2 * Math.PI * 34; // r=34
  const dashArray = `${(confidence / 100) * circumference} ${circumference}`;

  return (
    <div
      className="rounded-xl border p-5 h-full flex flex-col"
      style={{ background: "rgba(15,23,42,0.7)", borderColor: style.border }}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-5">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">ML Forecasting</h3>
          <p className="text-[9px] text-slate-600 font-mono mt-0.5">Model {model} · Active</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Risk badge */}
          <motion.div
            key={risk}
            initial={{ scale: 0.85 }}
            animate={{ scale: 1 }}
            className="px-2.5 py-1 rounded-full text-[10px] font-bold border"
            style={{ color: style.color, background: style.bg, borderColor: style.border }}
          >
            {risk.toUpperCase()} RISK
          </motion.div>
          <button
            onClick={handleRefresh}
            title="Reset forecast"
            className="p-1.5 rounded-md hover:bg-white/10 text-slate-500 hover:text-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setRunning(r => !r)}
            title={running ? "Pause countdown" : "Resume countdown"}
            className="p-1.5 rounded-md hover:bg-white/10 text-slate-500 hover:text-slate-200 transition-colors"
          >
            <Timer className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-2 gap-4 flex-grow min-h-0">
        {/* Left column */}
        <div className="space-y-4 flex flex-col justify-around">
          {/* Countdown */}
          <div>
            <div className="text-[9px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
              <Timer className="w-3 h-3" /> Peak Lead Time
            </div>
            <motion.div
              key={Math.floor(countdown / 60)}
              className="font-mono font-bold text-xl tabular-nums"
              style={{ color: style.color }}
            >
              {fmt(countdown)}
            </motion.div>
            <div className="text-[9px] text-slate-600 mt-0.5">
              {running ? "Counting down…" : "⏸ Paused"}
            </div>
          </div>

          {/* Probable class */}
          <div>
            <div className="text-[9px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Probable Class
            </div>
            <div className="text-xl font-bold font-mono" style={{ color: "#f59e0b" }}>
              {probableClass}
            </div>
            <div className="text-[9px] text-slate-600">GOES X-ray class</div>
          </div>

          {/* Pause/play button */}
          <button
            onClick={() => setRunning(r => !r)}
            className="text-[10px] font-bold uppercase px-3 py-2 rounded-lg border transition-all w-full flex items-center justify-center gap-1.5"
            style={{
              color: running ? "#ef4444" : "#22c55e",
              borderColor: running ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)",
              background: running ? "rgba(239,68,68,0.08)" : "rgba(34,197,94,0.08)",
            }}
          >
            <ChevronUp className="w-3 h-3" />
            {running ? "Pause" : "Resume"}
          </button>
        </div>

        {/* Right column: confidence ring */}
        <div className="flex flex-col items-center justify-center border-l pl-4" style={{ borderColor: "#ffffff08" }}>
          <div className="relative w-24 h-24">
            <svg className="w-full h-full" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="48" cy="48" r="34" fill="none" stroke="#1e293b" strokeWidth="5" />
              <motion.circle
                cx="48"
                cy="48"
                r="34"
                fill="none"
                stroke={style.color}
                strokeWidth="5"
                strokeDasharray={dashArray}
                strokeLinecap="round"
                animate={{ strokeDasharray: dashArray }}
                transition={{ duration: 0.6, ease: "easeInOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold font-mono" style={{ color: style.color }}>
                {confidence.toFixed(0)}%
              </span>
              <span className="text-[9px] text-slate-500 uppercase font-bold">Conf.</span>
            </div>
          </div>

          {/* Risk bar */}
          <div className="mt-4 w-full space-y-1">
            {(["Low", "Moderate", "High", "Severe"] as RiskLevel[]).map(r => (
              <div key={r} className="flex items-center gap-1.5">
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: risk === r ? RISK_STYLE[r].color : "#1e293b" }}
                />
                <span
                  className="text-[9px] font-bold uppercase"
                  style={{ color: risk === r ? RISK_STYLE[r].color : "#334155" }}
                >
                  {r}
                </span>
                {risk === r && (
                  <span className="ml-auto text-[8px] font-bold" style={{ color: RISK_STYLE[r].color }}>◀</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer alert */}
      <div
        className="mt-5 pt-3 border-t flex items-start gap-2 text-[10px] text-slate-500"
        style={{ borderColor: "#1e293b" }}
      >
        <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" style={{ color: style.color }} />
        <span>
          {risk === "Severe"
            ? "IMMINENT: Active region 3451 X-class configuration. Issue geo-storm watch."
            : risk === "High"
            ? "Elevated: AR3451 showing rapid flux rope emergence — M-flare likely."
            : "Active Region 3451 β-γ-δ configuration — M-class potential within 3h."}
        </span>
      </div>
    </div>
  );
}
