import { NavLink, Outlet } from "react-router";
import { useState, useEffect, useRef } from "react";
import { LayoutDashboard, Activity, Database, Globe, Bell, Zap, Settings, AlertCircle, X } from "lucide-react";
import { useSW } from "./context/SpaceWeatherContext";
import { toast } from "sonner";

const NAV = [
  { to: "/",          icon: LayoutDashboard, label: "Dashboard"     },
  { to: "/activity",  icon: Activity,         label: "Activity"      },
  { to: "/catalogue", icon: Database,          label: "Catalogue"     },
  { to: "/global",    icon: Globe,             label: "Space Weather" },
  { to: "/alerts",    icon: Bell,              label: "Alerts"        },
];

const CLASS_ALERT_COLOR: Record<string, string> = {
  A: "#94a3b8", B: "#3b82f6", C: "#22c55e", M: "#f59e0b", X: "#ef4444",
};

function useClock() {
  const [t, setT] = useState(() => new Date().toUTCString().split(" ")[4] + " UTC");
  useEffect(() => {
    const id = setInterval(() => setT(new Date().toUTCString().split(" ")[4] + " UTC"), 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export function Layout() {
  const { currentClass, currentFlux, alertHistory } = useSW();
  const activeAlertCount = alertHistory.filter(a => !a.resolved).length;
  const prevClassRef  = useRef(currentClass);
  const [alertLog, setAlertLog]   = useState<{ id: string; msg: string; cls: string; time: string }[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const clock = useClock();

  useEffect(() => {
    if (currentClass === prevClassRef.current) return;
    if (currentClass === "M" || currentClass === "X") {
      toast.error(`${currentClass}-Class flare detected`, {
        description: `Peak flux ${(currentFlux * 1e5).toFixed(2)} × 10⁻⁵ W/m²`,
        duration: 10000,
        icon: <AlertCircle className="w-4 h-4 text-red-500" />,
      });
      setAlertLog(l => [{
        id: `${Date.now()}`,
        msg: `${currentClass}-Class event · flux ${(currentFlux * 1e5).toFixed(2)}e-5 W/m²`,
        cls: currentClass,
        time: new Date().toUTCString().split(" ")[4],
      }, ...l].slice(0, 20));
    } else if (currentClass === "C") {
      toast.warning("C-Class activity detected", { duration: 5000 });
    }
    prevClassRef.current = currentClass;
  }, [currentClass, currentFlux]);

  const clsColor = CLASS_ALERT_COLOR[currentClass] ?? "#94a3b8";

  return (
    <div className="flex h-screen overflow-hidden text-slate-200" style={{ background: "#03020A" }}>

      {/* ── Sidebar ── */}
      <aside
        className="w-14 flex flex-col items-center py-5 border-r shrink-0 z-20"
        style={{ borderColor: "#ffffff08", background: "rgba(0,0,0,0.35)" }}
      >
        <div className="mb-8" style={{ color: "#22d3ee" }}>
          <Zap className="w-7 h-7 fill-current" />
        </div>

        <nav className="flex flex-col gap-3 flex-grow">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              title={label}
              className={({ isActive }) =>
                `p-2 rounded-lg transition-all flex items-center justify-center relative ${
                  isActive
                    ? "bg-cyan-400/15 shadow-[0_0_14px_rgba(34,211,238,0.2)]"
                    : "hover:bg-white/6 text-slate-500 hover:text-slate-300"
                }`
              }
              style={({ isActive }) => isActive ? { color: "#22d3ee" } : {}}
            >
              <Icon className="w-5 h-5" />
              {/* Badge for alerts page */}
              {to === "/alerts" && activeAlertCount > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 rounded-full text-[8px] font-bold flex items-center justify-center text-white border border-[#03020A] px-0.5"
                  style={{ background: "#ef4444" }}
                >
                  {activeAlertCount > 9 ? "9+" : activeAlertCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-4 items-center">
          {/* Class indicator dot */}
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{ background: clsColor, boxShadow: `0 0 8px ${clsColor}` }}
            title={`Current class: ${currentClass}`}
          />
          <button title="Settings" className="p-2 text-slate-600 hover:text-slate-300 transition-colors">
            <Settings className="w-4.5 h-4.5" />
          </button>
          <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold select-none">
            JD
          </div>
        </div>
      </aside>

      {/* ── Right column: header + page + footer ── */}
      <div className="flex-grow flex flex-col overflow-hidden min-w-0">

        {/* Header */}
        <header
          className="h-13 border-b px-6 flex items-center justify-between shrink-0"
          style={{ borderColor: "#ffffff08", background: "rgba(0,0,0,0.18)", height: 52 }}
        >
          <div className="flex items-center gap-4">
            <span className="text-base font-black tracking-tighter uppercase italic select-none">
              Helios<span style={{ color: "#22d3ee" }}>Monitor</span>
            </span>
            <div className="h-3 w-px bg-white/10" />
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-500">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: "#22c55e", boxShadow: "0 0 7px #22c55e" }}
              />
              Satellite Link Active
            </div>
            <div
              className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold border"
              style={{ color: clsColor, borderColor: clsColor + "40", background: clsColor + "14" }}
            >
              GOES {currentClass}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[10px] font-mono text-slate-500 tabular-nums">{clock}</span>
            <button
              onClick={() => setDrawerOpen(o => !o)}
              className="relative p-1.5 text-slate-400 hover:text-white transition-colors"
              title="Alert log"
            >
              <Bell className="w-4.5 h-4.5" />
              {alertLog.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-[8px] font-bold flex items-center justify-center text-white border border-[#03020A]">
                  {alertLog.length}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Alert drawer */}
        {drawerOpen && (
          <div
            className="border-b px-5 py-3 shrink-0 flex flex-col gap-2"
            style={{ borderColor: "rgba(239,68,68,0.25)", background: "rgba(239,68,68,0.05)" }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">
                Alert Log — {alertLog.length} event{alertLog.length !== 1 ? "s" : ""}
              </span>
              <div className="flex gap-3">
                <button onClick={() => setAlertLog([])} className="text-[10px] text-slate-500 hover:text-white transition-colors">Clear</button>
                <button onClick={() => setDrawerOpen(false)} className="text-slate-500 hover:text-white transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {alertLog.slice(0, 4).map(a => (
              <div key={a.id} className="flex items-center gap-3 text-[10px]">
                <span
                  className="font-bold px-1.5 py-0.5 rounded"
                  style={{ color: CLASS_ALERT_COLOR[a.cls], background: CLASS_ALERT_COLOR[a.cls] + "20" }}
                >{a.cls}</span>
                <span className="text-slate-400 flex-grow">{a.msg}</span>
                <span className="font-mono text-slate-600">{a.time}</span>
              </div>
            ))}
          </div>
        )}

        {/* Page content */}
        <div className="flex-grow overflow-y-auto min-h-0" style={{ scrollbarWidth: "thin", scrollbarColor: "#1e293b transparent" }}>
          <Outlet />
        </div>

        {/* Footer */}
        <footer
          className="h-7 border-t px-6 flex items-center justify-between shrink-0 text-[9px] uppercase font-bold text-slate-600 tracking-widest"
          style={{ borderColor: "#ffffff05", background: "rgba(0,0,0,0.5)" }}
        >
          <div className="flex gap-5">
            <span>Mauna Loa Obs · 19.5362°N 155.5763°W</span>
          </div>
          <div className="flex gap-5">
            <span style={{ color: "#22d3ee55" }}>AES-256 Encrypted</span>
            <span className="tabular-nums">{clock}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
