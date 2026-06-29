import { Download, Search } from "lucide-react";
import { FlareEvent } from "../hooks/useSpaceWeather";

interface FlareCatalogueProps {
  events: FlareEvent[];
}

export function FlareCatalogue({ events }: FlareCatalogueProps) {
  const exportToCSV = () => {
    const headers = "ID,Timestamp,Class,Peak Flux,Duration (min),Region\n";
    const rows = events.map(e => `${e.id},${e.timestamp},${e.class},${e.peakFlux.toExponential(2)},${e.duration},${e.region}`).join("\n");
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', `flare_catalogue_${new Date().toISOString().split('T')[0]}.csv`);
    a.click();
  };

  return (
    <div className="bg-card/40 border border-border/50 rounded-xl flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-border/50 flex justify-between items-center bg-muted/10">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Master Flare Catalogue</h3>
        <div className="flex gap-2">
          <button 
            onClick={exportToCSV}
            className="flex items-center gap-1.5 px-3 py-1 bg-primary/10 hover:bg-primary/20 text-primary rounded-md transition-colors text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search regions..."
              className="bg-muted/20 border border-border/20 rounded-md py-1 pl-7 pr-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary w-40"
            />
          </div>
        </div>
      </div>

      <div className="flex-grow overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-muted/20 backdrop-blur-md border-b border-border/20">
            <tr>
              <th className="px-4 py-3 font-bold text-muted-foreground uppercase">Timestamp</th>
              <th className="px-4 py-3 font-bold text-muted-foreground uppercase">Class</th>
              <th className="px-4 py-3 font-bold text-muted-foreground uppercase">Peak Flux</th>
              <th className="px-4 py-3 font-bold text-muted-foreground uppercase">Duration</th>
              <th className="px-4 py-3 font-bold text-muted-foreground uppercase">Region</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/20">
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-white/5 transition-colors group">
                <td className="px-4 py-3 font-mono text-muted-foreground">{event.timestamp}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded font-bold ${
                    event.class === 'X' ? 'bg-red-500/20 text-red-400' :
                    event.class === 'M' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-slate-400/20 text-slate-400'
                  }`}>
                    {event.class}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono">{event.peakFlux.toExponential(2)}</td>
                <td className="px-4 py-3 text-muted-foreground">{event.duration}m</td>
                <td className="px-4 py-3 font-semibold group-hover:text-primary transition-colors">{event.region}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
