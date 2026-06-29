import { Radio, Satellite, MapPin, Wind, Zap } from "lucide-react";

export function ImpactPanel() {
  const indicators = [
    { label: "Radio Blackout", value: "R1", status: "Minor", icon: Radio, color: "text-blue-400" },
    { label: "Solar Radiation", value: "S0", status: "Quiet", icon: Zap, color: "text-green-500" },
    { label: "Geomagnetic (Kp)", value: "3", status: "Active", icon: Wind, color: "text-amber-500" },
    { label: "Satellite Drag", value: "High", status: "Nominal", icon: Satellite, color: "text-cyan-400" },
    { label: "GPS Interference", value: "15m", status: "Elevated", icon: MapPin, color: "text-amber-400" },
  ];

  return (
    <div className="bg-card/40 border border-border/50 rounded-xl p-6 h-full flex flex-col">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Space Weather Impact</h3>
      
      <div className="space-y-4 flex-grow">
        {indicators.map((item) => (
          <div key={item.label} className="flex items-center gap-4 group">
            <div className={`p-2 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors ${item.color}`}>
              <item.icon className="w-5 h-5" />
            </div>
            <div className="flex-grow">
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-bold text-muted-foreground">{item.label}</span>
                <span className={`text-xs font-mono font-bold ${item.color}`}>{item.value}</span>
              </div>
              <div className="w-full h-1 bg-muted/20 rounded-full mt-1.5 overflow-hidden">
                <div 
                    className={`h-full bg-current ${item.color} opacity-80`} 
                    style={{ width: item.status === 'Quiet' ? '20%' : item.status === 'Nominal' ? '30%' : '65%' }} 
                />
              </div>
              <div className="text-[9px] uppercase tracking-tighter text-muted-foreground/60 mt-1">Status: {item.status}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
        <div className="flex items-center gap-2 mb-1">
          <Zap className="w-3.5 h-3.5 text-red-500" />
          <span className="text-[10px] font-bold text-red-400 uppercase">Alert: HF Comms Interference</span>
        </div>
        <p className="text-[10px] text-muted-foreground leading-tight">
          Degradation of HF radio signals observed on sunlit side of Earth due to recent C-class event.
        </p>
      </div>
    </div>
  );
}
