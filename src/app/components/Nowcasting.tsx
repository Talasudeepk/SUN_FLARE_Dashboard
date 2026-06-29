import { motion, AnimatePresence } from "motion/react";
import { FlareClass } from "../hooks/useSpaceWeather";

interface NowcastingPanelProps {
  currentClass: FlareClass;
  currentFlux: number;
}

const CLASS_COLORS: Record<FlareClass, string> = {
  A: "text-slate-400 bg-slate-400/10 border-slate-400/20",
  B: "text-blue-400 bg-blue-400/10 border-blue-400/20",
  C: "text-green-400 bg-green-400/10 border-green-400/20",
  M: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  X: "text-red-500 bg-red-500/20 border-red-500/30",
};

export function NowcastingPanel({ currentClass, currentFlux }: NowcastingPanelProps) {
  return (
    <div className="bg-card/40 border border-border/50 rounded-xl p-6 flex flex-col justify-between h-full">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Flare Class Nowcasting</h3>
        <div className="flex items-baseline gap-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentClass}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.2, opacity: 0 }}
              className={`text-6xl font-black px-4 py-2 rounded-lg border-2 ${CLASS_COLORS[currentClass]}`}
            >
              {currentClass}
            </motion.div>
          </AnimatePresence>
          <div className="flex flex-col">
            <span className="text-2xl font-mono text-foreground">
              {(currentFlux * 1e5).toFixed(2)}
              <span className="text-xs text-muted-foreground ml-1">x 10⁻⁵ W/m²</span>
            </span>
            <span className="text-xs uppercase font-bold text-muted-foreground">Current Flux</span>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-2">
        <div className="flex justify-between text-xs font-mono uppercase text-muted-foreground">
          <span>Thresholds</span>
          <span>Status: Normal</span>
        </div>
        <div className="h-2 w-full bg-muted/20 rounded-full flex overflow-hidden border border-border/10">
          <div className="h-full bg-slate-400/40 w-[20%]" />
          <div className="h-full bg-blue-400/40 w-[20%]" />
          <div className="h-full bg-green-400/40 w-[20%]" />
          <div className="h-full bg-amber-400/40 w-[20%]" />
          <div className="h-full bg-red-500/40 w-[20%]" />
        </div>
        <div className="flex justify-between px-1 text-[10px] font-bold text-muted-foreground/60">
          <span>A</span>
          <span>B</span>
          <span>C</span>
          <span>M</span>
          <span>X</span>
        </div>
      </div>
    </div>
  );
}

export function HardnessRatioWidget({ ratio }: { ratio: number }) {
  const isHigh = ratio > 0.6;
  
  return (
    <div className="bg-card/40 border border-border/50 rounded-xl p-6 h-full">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Hardness Ratio (H/S)</h3>
      
      <div className="relative h-24 flex items-center justify-center">
        <div className="absolute inset-0 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
                <circle
                    cx="50%"
                    cy="50%"
                    r="38"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-muted/10"
                />
                <circle
                    cx="50%"
                    cy="50%"
                    r="38"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeDasharray={`${ratio * 239} 239`}
                    className={isHigh ? "text-amber-500" : "text-cyan-500"}
                />
            </svg>
        </div>
        <div className="text-center z-10">
            <div className="text-2xl font-bold font-mono">{(ratio).toFixed(3)}</div>
            <div className={`text-[10px] font-bold uppercase ${isHigh ? "text-amber-500" : "text-cyan-500"}`}>
                {isHigh ? "Thermal" : "Non-Thermal"}
            </div>
        </div>
      </div>
      
      <div className="mt-4 p-2 rounded bg-black/20 border border-border/10 text-[10px] text-muted-foreground leading-tight">
        {ratio > 0.7 ? "Flagged: Potential False Positive due to Hard X-ray background." : "Spectral signature consistent with solar origin."}
      </div>
    </div>
  );
}
