import { useState, useRef } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ReferenceLine,
} from "recharts";
import { DataPoint } from "../hooks/useSpaceWeather";
import { Pause, Play, Eye, EyeOff, RotateCcw, Download } from "lucide-react";

const GOES_THRESHOLDS = [
  { value: 1e-8, label: "B", color: "#3b82f6" },
  { value: 1e-7, label: "C", color: "#22c55e" },
  { value: 1e-6, label: "M", color: "#f59e0b" },
  { value: 1e-5, label: "X", color: "#ef4444" },
];

function getFlareClass(flux: number): string {
  if (flux >= 1e-4) return "X";
  if (flux >= 1e-5) return "M";
  if (flux >= 1e-6) return "C";
  if (flux >= 1e-7) return "B";
  return "A";
}

const CLASS_COLOR: Record<string, string> = {
  A: "#94a3b8", B: "#3b82f6", C: "#22c55e", M: "#f59e0b", X: "#ef4444",
};

interface ChannelPanelProps {
  data: DataPoint[];
  channel: "solexs" | "helios";
}

function ChannelPanel({ data, channel }: ChannelPanelProps) {
  const [paused, setPaused] = useState(false);
  const [showLine, setShowLine] = useState(true);
  const [showThresholds, setShowThresholds] = useState(true);
  const frozenRef = useRef<DataPoint[]>([]);

  const isSolexs = channel === "solexs";
  const color = isSolexs ? "#22d3ee" : "#fbbf24";
  const title = isSolexs ? "SoLEXS — Soft X-Ray" : "HELIOS — Hard X-Ray";
  const band = isSolexs ? "1–8 Å" : "0.5–4 Å";

  const displayData = paused ? frozenRef.current : data;
  const latest = displayData[displayData.length - 1];
  const latestFlux = latest ? latest[channel] : 0;
  const flareClass = getFlareClass(latestFlux);
  const classColor = CLASS_COLOR[flareClass];

  const handlePause = () => {
    if (!paused) frozenRef.current = [...data];
    setPaused(p => !p);
  };

  const handleReset = () => {
    setPaused(false);
    frozenRef.current = [];
  };

  const handleExport = () => {
    const src = paused ? frozenRef.current : data;
    const csv = "time,flux\n" + src.map(d => `${d.time},${d[channel].toExponential(6)}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${channel}_light_curve_${Date.now()}.csv`;
    a.click();
  };

  const formatTime = (t: number) =>
    new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const formatFlux = (f: number) => f.toExponential(0);

  return (
    <div
      className="rounded-xl border p-4 flex flex-col gap-3"
      style={{
        background: "rgba(15,23,42,0.7)",
        borderColor: paused ? "#f59e0b40" : `${color}30`,
        boxShadow: paused ? "0 0 0 1px #f59e0b20 inset" : `0 0 12px ${color}08`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {/* Live pulse or paused indicator */}
          {paused ? (
            <span className="w-2 h-2 rounded-full bg-amber-400" />
          ) : (
            <span className="relative flex w-2 h-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60" style={{ backgroundColor: color }} />
              <span className="relative inline-flex rounded-full w-2 h-2" style={{ backgroundColor: color }} />
            </span>
          )}
          <div>
            <div className="text-xs font-bold uppercase tracking-widest" style={{ color }}>
              {title}
            </div>
            <div className="text-[9px] text-slate-500 font-mono">{band} • GOES-style scale</div>
          </div>
          {paused && (
            <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-bold border border-amber-500/30 ml-1">
              PAUSED
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Live flux badge */}
          <div className="flex items-center gap-1.5 bg-black/40 border border-white/5 rounded-lg px-2.5 py-1">
            <span className="text-[10px] font-mono font-bold" style={{ color: classColor }}>
              {flareClass}
            </span>
            <span className="text-[10px] font-mono text-slate-300">
              {latestFlux.toExponential(2)}
            </span>
            <span className="text-[9px] text-slate-500">W/m²</span>
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowThresholds(s => !s)}
              title="Toggle GOES thresholds"
              className="p-1.5 rounded-md transition-colors hover:bg-white/10 text-slate-400 hover:text-slate-200"
            >
              <span className="text-[9px] font-bold">TH</span>
            </button>
            <button
              onClick={() => setShowLine(s => !s)}
              title={showLine ? "Hide trace" : "Show trace"}
              className="p-1.5 rounded-md transition-colors hover:bg-white/10 text-slate-400 hover:text-slate-200"
            >
              {showLine ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={handleReset}
              title="Reset / unfreeze"
              className="p-1.5 rounded-md transition-colors hover:bg-white/10 text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handlePause}
              title={paused ? "Resume live feed" : "Pause feed"}
              className="p-1.5 rounded-md transition-colors font-bold"
              style={{
                background: paused ? "#f59e0b20" : `${color}20`,
                color: paused ? "#fbbf24" : color,
              }}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={handleExport}
              title="Export CSV"
              className="p-1.5 rounded-md transition-colors hover:bg-white/10 text-slate-400 hover:text-slate-200"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[148px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={displayData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="time"
              tickFormatter={formatTime}
              stroke="#334155"
              fontSize={9}
              minTickGap={50}
              tick={{ fill: "#475569" }}
              tickLine={false}
            />
            <YAxis
              scale="log"
              domain={[1e-9, 1e-3]}
              ticks={[1e-9, 1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3]}
              tickFormatter={formatFlux}
              stroke="#334155"
              fontSize={9}
              tick={{ fill: "#475569" }}
              tickLine={false}
              width={52}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: `1px solid ${color}50`,
                fontSize: "11px",
                borderRadius: "8px",
                padding: "8px 12px",
              }}
              labelFormatter={formatTime}
              formatter={(val: number) => [
                val.toExponential(4) + " W/m²",
                isSolexs ? "SoLEXS" : "HELIOS",
              ]}
            />
            {/* GOES threshold reference lines */}
            {showThresholds &&
              GOES_THRESHOLDS.map(({ value, label, color: rc }) => (
                <ReferenceLine
                  key={label}
                  y={value}
                  stroke={rc}
                  strokeDasharray="4 4"
                  strokeWidth={0.8}
                  strokeOpacity={0.5}
                  label={{ value: label, position: "right", fill: rc, fontSize: 8 }}
                />
              ))}
            {showLine && (
              <Line
                key={channel}
                type="monotone"
                dataKey={channel}
                stroke={color}
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
                strokeOpacity={0.95}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom: flux class scale bar */}
      <div className="flex items-center gap-1.5">
        <span className="text-[9px] text-slate-600 font-mono mr-1">GOES:</span>
        {(["A", "B", "C", "M", "X"] as const).map(cls => (
          <div
            key={cls}
            className="flex-1 text-center text-[9px] font-bold py-0.5 rounded transition-all"
            style={{
              background: CLASS_COLOR[cls] + (flareClass === cls ? "33" : "12"),
              color: CLASS_COLOR[cls],
              border: `1px solid ${CLASS_COLOR[cls]}${flareClass === cls ? "60" : "20"}`,
              transform: flareClass === cls ? "scaleY(1.15)" : "none",
            }}
          >
            {cls}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LightCurve({ data }: { data: DataPoint[] }) {
  return (
    <div className="space-y-4">
      <ChannelPanel data={data} channel="solexs" />
      <ChannelPanel data={data} channel="helios" />
    </div>
  );
}
