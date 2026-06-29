import { useState, useMemo } from "react";
import { useSW } from "../context/SpaceWeatherContext";
import { type FlareClass, type FlareEvent } from "../hooks/useSpaceWeather";
import { Download, Search, ChevronUp, ChevronDown, ChevronsUpDown, Database, Filter } from "lucide-react";

const CLS_COLOR: Record<FlareClass, string> = {
  A: "#94a3b8", B: "#3b82f6", C: "#22c55e", M: "#f59e0b", X: "#ef4444",
};

type SortKey = keyof FlareEvent;
type SortDir = "asc" | "desc";

function SortIcon({ col, sort }: { col: SortKey; sort: { key: SortKey; dir: SortDir } }) {
  if (sort.key !== col) return <ChevronsUpDown className="w-3 h-3 text-slate-600" />;
  return sort.dir === "asc" ? <ChevronUp className="w-3 h-3 text-cyan-400" /> : <ChevronDown className="w-3 h-3 text-cyan-400" />;
}

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="rounded-xl border px-4 py-3 flex flex-col gap-1" style={{ background: "rgba(15,23,42,0.65)", borderColor: color ? color + "28" : "#ffffff0d" }}>
      <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">{label}</span>
      <span className="text-xl font-bold font-mono" style={{ color: color ?? "#e2e8f0" }}>{value}</span>
    </div>
  );
}

const PAGE_SIZE = 12;

export function CataloguePage() {
  const { catalogue } = useSW();
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState<Set<FlareClass>>(new Set(["A","B","C","M","X"]));
  const [cmeOnly, setCmeOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "timestamp", dir: "desc" });
  const [page, setPage] = useState(1);

  const toggleClass = (c: FlareClass) => {
    setClassFilter(prev => {
      const next = new Set(prev);
      next.has(c) ? next.delete(c) : next.add(c);
      return next;
    });
    setPage(1);
  };

  const filtered = useMemo(() => {
    let rows = [...catalogue];
    if (search) rows = rows.filter(e => e.region.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase()) || e.class.toLowerCase().includes(search.toLowerCase()));
    rows = rows.filter(e => classFilter.has(e.class));
    if (cmeOnly) rows = rows.filter(e => e.cmeAssociated);
    rows.sort((a, b) => {
      let av: string | number = a[sort.key] as string | number;
      let bv: string | number = b[sort.key] as string | number;
      if (sort.key === "peakFlux" || sort.key === "hardnessRatio" || sort.key === "duration") {
        av = Number(av); bv = Number(bv);
      }
      return sort.dir === "asc" ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });
    return rows;
  }, [catalogue, search, classFilter, cmeOnly, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows   = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSort = (key: SortKey) => {
    setSort(prev => prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" });
    setPage(1);
  };

  const exportCSV = () => {
    const hdr = "ID,Timestamp,Class,Peak Flux (W/m²),Duration (min),Region,Hardness Ratio,CME\n";
    const rows = filtered.map(e => `${e.id},${e.timestamp},${e.class},${e.peakFlux.toExponential(3)},${e.duration},${e.region},${e.hardnessRatio},${e.cmeAssociated}`).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([hdr + rows], { type: "text/csv" }));
    a.download = `helios_catalogue_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const exportVOTable = () => {
    const xml = `<?xml version="1.0"?>\n<VOTABLE version="1.3">\n  <RESOURCE>\n    <TABLE name="FlareCatalogue">\n      <FIELD name="ID" datatype="char"/>\n      <FIELD name="Timestamp" datatype="char"/>\n      <FIELD name="Class" datatype="char"/>\n      <FIELD name="PeakFlux" datatype="double" unit="W/m2"/>\n      <FIELD name="Duration" datatype="int" unit="min"/>\n      <FIELD name="Region" datatype="char"/>\n      <FIELD name="HardnessRatio" datatype="double"/>\n      <FIELD name="CME" datatype="boolean"/>\n      <DATA><TABLEDATA>\n${filtered.map(e => `        <TR><TD>${e.id}</TD><TD>${e.timestamp}</TD><TD>${e.class}</TD><TD>${e.peakFlux.toExponential(3)}</TD><TD>${e.duration}</TD><TD>${e.region}</TD><TD>${e.hardnessRatio}</TD><TD>${e.cmeAssociated}</TD></TR>`).join("\n")}\n      </TABLEDATA></DATA>\n    </TABLE>\n  </RESOURCE>\n</VOTABLE>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([xml], { type: "application/xml" }));
    a.download = `helios_catalogue_${new Date().toISOString().split("T")[0]}.xml`;
    a.click();
  };

  const xCount  = catalogue.filter(e => e.class === "X").length;
  const mCount  = catalogue.filter(e => e.class === "M").length;
  const cCount  = catalogue.filter(e => e.class === "C").length;
  const cmeCount = catalogue.filter(e => e.cmeAssociated).length;

  const COLS: { key: SortKey; label: string; w?: string }[] = [
    { key: "id",             label: "Event ID",    w: "w-32"  },
    { key: "timestamp",      label: "Timestamp",   w: "w-44"  },
    { key: "class",          label: "Class",       w: "w-16"  },
    { key: "peakFlux",       label: "Peak Flux",   w: "w-32"  },
    { key: "duration",       label: "Duration",    w: "w-20"  },
    { key: "region",         label: "Region",      w: "w-24"  },
    { key: "hardnessRatio",  label: "H/S Ratio",   w: "w-24"  },
    { key: "cmeAssociated",  label: "CME",         w: "w-14"  },
  ];

  return (
    <div className="p-5 space-y-5 max-w-[1700px] mx-auto">

      {/* Title */}
      <div className="flex items-center gap-3">
        <Database className="w-5 h-5 text-cyan-400" />
        <h1 className="text-sm font-bold uppercase tracking-widest text-slate-400">Master Flare Catalogue</h1>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Total Events" value={catalogue.length} />
        <StatCard label="X-Class"      value={xCount}          color="#ef4444" />
        <StatCard label="M-Class"      value={mCount}          color="#f59e0b" />
        <StatCard label="C-Class"      value={cCount}          color="#22c55e" />
        <StatCard label="CME Associated" value={cmeCount}      color="#a78bfa" />
      </div>

      {/* Filter / search bar */}
      <div
        className="rounded-xl border px-4 py-3 flex flex-wrap items-center gap-4"
        style={{ background: "rgba(15,23,42,0.55)", borderColor: "#ffffff0d" }}
      >
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
          <input
            type="text"
            placeholder="Search ID, region, class…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="border rounded-lg py-1.5 pl-8 pr-3 text-xs w-52 focus:outline-none focus:ring-1 transition-colors"
            style={{ background: "rgba(255,255,255,0.04)", borderColor: "#ffffff14", color: "#94a3b8", "--tw-ring-color": "#22d3ee40" } as React.CSSProperties}
          />
        </div>

        {/* Class filter pills */}
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-600" />
          {(["A","B","C","M","X"] as FlareClass[]).map(c => (
            <button
              key={c}
              onClick={() => toggleClass(c)}
              className="px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all"
              style={{
                color: classFilter.has(c) ? CLS_COLOR[c] : "#334155",
                background: classFilter.has(c) ? CLS_COLOR[c] + "20" : "transparent",
                borderColor: classFilter.has(c) ? CLS_COLOR[c] + "50" : "#1e293b",
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {/* CME toggle */}
        <button
          onClick={() => { setCmeOnly(o => !o); setPage(1); }}
          className="px-3 py-1 rounded-lg text-[10px] font-bold border transition-all"
          style={{
            color: cmeOnly ? "#a78bfa" : "#475569",
            background: cmeOnly ? "#a78bfa20" : "transparent",
            borderColor: cmeOnly ? "#a78bfa50" : "#1e293b",
          }}
        >
          CME only
        </button>

        <div className="ml-auto flex gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all hover:bg-cyan-400/10"
            style={{ color: "#22d3ee", borderColor: "#22d3ee30", background: "transparent" }}
          >
            <Download className="w-3 h-3" /> CSV
          </button>
          <button
            onClick={exportVOTable}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all hover:bg-purple-400/10"
            style={{ color: "#a78bfa", borderColor: "#a78bfa30", background: "transparent" }}
          >
            <Download className="w-3 h-3" /> VOTable
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border overflow-hidden" style={{ background: "rgba(10,16,30,0.8)", borderColor: "#ffffff0d" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead style={{ background: "rgba(15,23,42,0.8)" }}>
              <tr>
                {COLS.map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className={`px-4 py-3 font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-slate-300 select-none whitespace-nowrap ${col.w ?? ""}`}
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      <SortIcon col={col.key} sort={sort} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "#ffffff06" }}>
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-600 text-sm">
                    No events match current filters.
                  </td>
                </tr>
              )}
              {pageRows.map(event => (
                <tr key={event.id} className="transition-colors group" style={{ borderColor: "#ffffff06" }}
                  onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                >
                  <td className="px-4 py-2.5 font-mono text-slate-400 text-[10px]">{event.id}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-400 text-[10px] whitespace-nowrap">{event.timestamp}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className="px-2 py-0.5 rounded font-bold text-[10px]"
                      style={{ color: CLS_COLOR[event.class], background: CLS_COLOR[event.class] + "20" }}
                    >{event.class}</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-300 text-[10px]">{event.peakFlux.toExponential(3)}</td>
                  <td className="px-4 py-2.5 text-slate-400 text-[10px]">{event.duration}m</td>
                  <td className="px-4 py-2.5">
                    <span className="font-bold text-[10px] text-cyan-400 group-hover:text-cyan-300 transition-colors">{event.region}</span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: event.hardnessRatio > 0.6 ? "#f59e0b" : "#64748b" }}>
                    {event.hardnessRatio.toFixed(3)}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {event.cmeAssociated
                      ? <span className="text-[9px] font-bold text-purple-400 bg-purple-400/15 px-1.5 py-0.5 rounded">YES</span>
                      : <span className="text-[9px] text-slate-600">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div
          className="px-4 py-3 border-t flex items-center justify-between text-[10px] text-slate-500"
          style={{ borderColor: "#ffffff0d", background: "rgba(15,23,42,0.6)" }}
        >
          <span>{filtered.length} event{filtered.length !== 1 ? "s" : ""} · page {page} of {totalPages}</span>
          <div className="flex gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-2.5 py-1 rounded border transition-colors disabled:opacity-30 hover:bg-white/8"
              style={{ borderColor: "#1e293b" }}
            >← Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const n = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              return n <= totalPages ? (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  className="px-2.5 py-1 rounded border transition-all font-mono"
                  style={{
                    borderColor: n === page ? "#22d3ee40" : "#1e293b",
                    background: n === page ? "#22d3ee15" : "transparent",
                    color: n === page ? "#22d3ee" : "#475569",
                  }}
                >{n}</button>
              ) : null;
            })}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-2.5 py-1 rounded border transition-colors disabled:opacity-30 hover:bg-white/8"
              style={{ borderColor: "#1e293b" }}
            >Next →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
