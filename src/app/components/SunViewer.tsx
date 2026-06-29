import { useState, useCallback } from "react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { Maximize2, Minimize2, RefreshCw, ZoomIn, ZoomOut, Target, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const WAVELENGTHS = [
  { label: "193 Å", color: "#22d3ee", desc: "Corona / Fe XII" },
  { label: "304 Å", color: "#f97316", desc: "Chromosphere / He II" },
  { label: "171 Å", color: "#facc15", desc: "Quiet corona / Fe IX" },
  { label: "094 Å", color: "#a78bfa", desc: "Flare / Fe XVIII" },
];

const HOTSPOTS = [
  { id: "AR3451", x: 43, y: 33, type: "flaring" as const, flare: "M2.4", mag: "β-γ-δ", lat: "N14°", lon: "E22°" },
  { id: "AR3448", x: 64, y: 57, type: "active" as const, flare: "B6", mag: "β-γ", lat: "S08°", lon: "W41°" },
  { id: "AR3455", x: 26, y: 62, type: "warning" as const, flare: "X-Risk", mag: "δ", lat: "S22°", lon: "E68°" },
];

const TYPE_STYLE = {
  flaring: { bg: "#ef4444", ring: "rgba(239,68,68,0.3)" },
  active: { bg: "#f59e0b", ring: "rgba(245,158,11,0.25)" },
  warning: { bg: "#a855f7", ring: "rgba(168,85,247,0.25)" },
};

export function SunViewer() {
  const [zoom, setZoom] = useState(1);
  const [wavelength, setWavelength] = useState(0);
  const [lastUpdate, setLastUpdate] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " UTC"
  );
  const [selected, setSelected] = useState<typeof HOTSPOTS[0] | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleZoomIn = () => setZoom(z => Math.min(z + 0.25, 3));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.25, 0.5));

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setLastUpdate(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " UTC"
      );
    }, 1200);
  }, []);

  const activeWl = WAVELENGTHS[wavelength];

  const panel = (
    <div className="flex flex-col h-full overflow-hidden rounded-xl border" style={{ borderColor: `${activeWl.color}30`, background: "#040a14" }}>
      {/* Header */}
      <div className="px-3 py-2 border-b flex justify-between items-center z-10 relative" style={{ borderColor: `${activeWl.color}20`, background: "rgba(4,10,20,0.8)" }}>
        <div className="flex items-center gap-2">
          <span className="relative flex w-2 h-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60" style={{ backgroundColor: "#ef4444" }} />
            <span className="relative inline-flex rounded-full w-2 h-2 bg-red-500" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: activeWl.color }}>
            SDO/AIA {activeWl.label} — {activeWl.desc}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={handleZoomOut} disabled={zoom <= 0.5} className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white disabled:opacity-30 transition-colors" title="Zoom out">
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[9px] font-mono text-slate-500 w-8 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={handleZoomIn} disabled={zoom >= 3} className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white disabled:opacity-30 transition-colors" title="Zoom in">
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleRefresh} className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors ml-1" title="Refresh image">
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setFullscreen(f => !f)}
            className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Wavelength selector */}
      <div className="flex border-b" style={{ borderColor: "#ffffff08" }}>
        {WAVELENGTHS.map((wl, i) => (
          <button
            key={wl.label}
            onClick={() => setWavelength(i)}
            className="flex-1 py-1.5 text-[9px] font-bold uppercase tracking-wider transition-all"
            style={{
              color: wavelength === i ? wl.color : "#475569",
              borderBottom: wavelength === i ? `2px solid ${wl.color}` : "2px solid transparent",
              background: wavelength === i ? `${wl.color}12` : "transparent",
            }}
          >
            {wl.label}
          </button>
        ))}
      </div>

      {/* Image area */}
      <div className="flex-grow relative bg-black overflow-hidden">
        {/* Tinted overlay for wavelength colour */}
        <div className="absolute inset-0 z-10 pointer-events-none" style={{ background: `radial-gradient(ellipse at center, ${activeWl.color}15 0%, transparent 70%)` }} />

        <div
          className="w-full h-full flex items-center justify-center transition-transform duration-300 ease-out"
          style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
        >
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1614642264762-d0a3b8bf3700?auto=format&fit=crop&q=80&w=900"
            alt="SDO/AIA live solar image"
            className="w-full h-full object-cover"
            style={{ filter: `hue-rotate(${wavelength * 60}deg) saturate(1.4) brightness(${refreshing ? 0.4 : 1})`, transition: "filter 0.4s" }}
          />
        </div>

        {/* Hotspots */}
        {HOTSPOTS.map((spot) => (
          <motion.button
            key={spot.id}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            whileHover={{ scale: 1.3 }}
            onClick={() => setSelected(s => s?.id === spot.id ? null : spot)}
            className="absolute cursor-pointer"
            style={{ left: `${spot.x}%`, top: `${spot.y}%`, transform: "translate(-50%, -50%)" }}
            title={`${spot.id} — ${spot.flare}`}
          >
            <div className="relative flex items-center justify-center">
              <div
                className="absolute rounded-full animate-ping opacity-50"
                style={{ width: 28, height: 28, background: TYPE_STYLE[spot.type].ring }}
              />
              <div
                className="w-4 h-4 rounded-full border-2 border-white/80 shadow-lg z-10"
                style={{ background: TYPE_STYLE[spot.type].bg }}
              />
              <div
                className="absolute top-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded text-[9px] font-bold border border-white/20 pointer-events-none"
                style={{ background: "rgba(0,0,0,0.85)" }}
              >
                {spot.id}
              </div>
            </div>
          </motion.button>
        ))}

        {/* Region detail popover */}
        <AnimatePresence>
          {selected && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className="absolute bottom-3 left-3 border rounded-lg backdrop-blur-md p-3 w-52 shadow-2xl z-30"
              style={{ background: "rgba(4,10,20,0.95)", borderColor: TYPE_STYLE[selected.type].bg + "60" }}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold" style={{ color: TYPE_STYLE[selected.type].bg }}>{selected.id}</span>
                <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-white transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1">
                {[
                  ["Activity", selected.flare],
                  ["Mag class", selected.mag],
                  ["Lat / Lon", `${selected.lat} / ${selected.lon}`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between text-[10px]">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-mono font-bold text-slate-200">{v}</span>
                  </div>
                ))}
              </div>
              <button
                className="mt-3 w-full py-1.5 rounded text-[10px] font-bold uppercase flex items-center justify-center gap-1.5 transition-colors"
                style={{ background: TYPE_STYLE[selected.type].bg + "30", color: TYPE_STYLE[selected.type].bg, border: `1px solid ${TYPE_STYLE[selected.type].bg}50` }}
              >
                <Target className="w-3 h-3" /> Lock Tracking
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div
        className="px-3 py-1.5 text-[9px] text-slate-500 flex justify-between items-center border-t"
        style={{ borderColor: "#ffffff08", background: "rgba(0,0,0,0.5)" }}
      >
        <span className="flex items-center gap-1">
          <RefreshCw className={`w-2.5 h-2.5 ${refreshing ? "animate-spin" : ""}`} />
          Updated: {lastUpdate}
        </span>
        <span className="font-mono">Zoom {Math.round(zoom * 100)}% · FOV 1.2 R☉</span>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 p-4" style={{ background: "rgba(0,0,0,0.95)" }}>
        {panel}
      </div>
    );
  }

  return <div className="h-full">{panel}</div>;
}
