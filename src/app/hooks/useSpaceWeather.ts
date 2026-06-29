import { useState, useEffect, useRef, useCallback } from "react";

export type FlareClass     = "A" | "B" | "C" | "M" | "X";
export type AlertSeverity  = "INFO" | "WATCH" | "WARNING" | "ALERT" | "CRITICAL";
export type AlertType      = "SOLAR_FLARE" | "GEOMAGNETIC" | "RADIATION" | "RADIO_BLACKOUT" | "CME" | "SOLAR_WIND";

export interface AlertEvent {
  id: string;
  time: number;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  region?: string;
  flareClass?: FlareClass;
  kp?: number;
  resolved: boolean;
  resolvedAt?: number;
}

export interface DataPoint {
  time: number;
  solexs: number;
  helios: number;
}

export interface KpPoint {
  time: number;
  kp: number;
  label: string;
}

export interface SolarWindPoint {
  time: number;
  speed: number;
  density: number;
  bz: number;
}

export interface FlareEvent {
  id: string;
  timestamp: string;
  class: FlareClass;
  peakFlux: number;
  duration: number;
  region: string;
  hardnessRatio: number;
  cmeAssociated: boolean;
}

export interface ClassTransition {
  id: string;
  time: number;
  fromClass: FlareClass;
  toClass: FlareClass;
  flux: number;
}

export interface SpaceWeatherState {
  data: DataPoint[];
  currentClass: FlareClass;
  currentFlux: number;
  hardnessRatio: number;
  kpIndex: number;
  kpHistory: KpPoint[];
  solarWindSpeed: number;
  solarWindDensity: number;
  bzComponent: number;
  protonFlux: number;
  solarWindHistory: SolarWindPoint[];
  catalogue: FlareEvent[];
  classTransitions: ClassTransition[];
  cmeProbability: number;
  alertHistory: AlertEvent[];
  resolveAlert: (id: string) => void;
}

function flareClass(flux: number): FlareClass {
  if (flux >= 1e-4) return "X";
  if (flux >= 1e-5) return "M";
  if (flux >= 1e-6) return "C";
  if (flux >= 1e-7) return "B";
  return "A";
}

function kpLabel(t: number) {
  const d = new Date(t);
  return `${d.getHours().toString().padStart(2, "0")}:00`;
}

const BASE = 1.5e-7;

// Pre-seeded historical alerts aligned with the catalogue
function seedAlerts(now: number): AlertEvent[] {
  return [
    {
      id: "AL-001", time: now - 27 * 3600000 + 55 * 60000,
      type: "SOLAR_FLARE", severity: "CRITICAL",
      title: "X1.5 Solar Flare — Extreme Event",
      message: "Extreme X-class flare detected from AR3448. Wide HF radio blackout on sunlit hemisphere. CME launch imminent.",
      region: "AR3448", flareClass: "X", resolved: true, resolvedAt: now - 25 * 3600000,
    },
    {
      id: "AL-002", time: now - 27 * 3600000 + 58 * 60000,
      type: "RADIO_BLACKOUT", severity: "ALERT",
      title: "HF Radio Blackout R3 — Wide Area",
      message: "High-frequency radio blackout R3 in progress. Degraded HF communications across sunlit hemisphere. SATCOM links may be affected.",
      resolved: true, resolvedAt: now - 26 * 3600000 - 30 * 60000,
    },
    {
      id: "AL-003", time: now - 27 * 3600000 + 90 * 60000,
      type: "CME", severity: "WARNING",
      title: "CME Launch Confirmed — Earth-directed",
      message: "Coronal mass ejection confirmed by LASCO C2/C3. Estimated Earth arrival 2026-06-30 08:00 UTC. Geomagnetic storm G2–G3 expected.",
      resolved: false,
    },
    {
      id: "AL-004", time: now - 22 * 3600000 + 22 * 60000,
      type: "SOLAR_FLARE", severity: "ALERT",
      title: "M2.8 Solar Flare — AR3448",
      message: "M-class flare from AR3448. Minor HF radio fade R1 on sunlit side. CME possible — monitoring.",
      region: "AR3448", flareClass: "M", resolved: true, resolvedAt: now - 21 * 3600000,
    },
    {
      id: "AL-005", time: now - 22 * 3600000 + 25 * 60000,
      type: "GEOMAGNETIC", severity: "WATCH",
      title: "Geomagnetic Storm Watch — G1 Possible",
      message: "Kp index reached 4.8. Geomagnetic storm G1 conditions possible within 24h. High-latitude aurora may be visible.",
      kp: 4.8, resolved: true, resolvedAt: now - 20 * 3600000,
    },
    {
      id: "AL-006", time: now - 19 * 3600000 + 1 * 60000,
      type: "SOLAR_FLARE", severity: "ALERT",
      title: "M6.3 Solar Flare — AR3448",
      message: "Strong M-class flare. Significant flux rope emergence. CME probable. GPS signal degradation possible at high latitudes.",
      region: "AR3448", flareClass: "M", resolved: true, resolvedAt: now - 17 * 3600000,
    },
    {
      id: "AL-007", time: now - 19 * 3600000 + 5 * 60000,
      type: "CME", severity: "WARNING",
      title: "CME Launch — Partial Halo",
      message: "Second CME launch associated with M6.3 event. Partial halo confirmed. Interaction with earlier CME likely — enhanced impact possible.",
      resolved: false,
    },
    {
      id: "AL-008", time: now - 12 * 3600000,
      type: "SOLAR_WIND", severity: "WATCH",
      title: "Solar Wind Speed Elevated",
      message: "Solar wind speed reached 580 km/s. Associated with high-speed stream from coronal hole. Minor magnetosphere compression expected.",
      resolved: true, resolvedAt: now - 10 * 3600000,
    },
    {
      id: "AL-009", time: now - 9 * 3600000 + 15 * 60000,
      type: "SOLAR_FLARE", severity: "WARNING",
      title: "C4.5 Solar Flare — AR3451",
      message: "Moderate C-class event from AR3451. Minor R1 radio fade possible. Region remains magnetically complex.",
      region: "AR3451", flareClass: "C", resolved: true, resolvedAt: now - 8 * 3600000,
    },
    {
      id: "AL-010", time: now - 6 * 3600000,
      type: "GEOMAGNETIC", severity: "WATCH",
      title: "Bz Southward Turning",
      message: "IMF Bz turning southward — reaching −8 nT. Enhanced reconnection possible. G1 conditions may develop if Bz sustains.",
      kp: 3.9, resolved: true, resolvedAt: now - 4 * 3600000,
    },
    {
      id: "AL-011", time: now - 5 * 3600000 + 15 * 60000,
      type: "SOLAR_FLARE", severity: "WARNING",
      title: "M1.2 Solar Flare — AR3448",
      message: "M1.2 flare from AR3448. HF radio fade R1 possible on sunlit hemisphere. Region β-γ-δ configuration maintained.",
      region: "AR3448", flareClass: "M", resolved: false,
    },
    {
      id: "AL-012", time: now - 4 * 3600000 + 15 * 60000,
      type: "RADIATION", severity: "WATCH",
      title: "Proton Flux Enhancement",
      message: "Elevated proton flux ≥10 MeV detected. S1 minor radiation storm threshold approached. Polar HF routes may experience noise.",
      resolved: false,
    },
    {
      id: "AL-013", time: now - 55 * 60000,
      type: "SOLAR_FLARE", severity: "WARNING",
      title: "C-Class Activity — AR3451",
      message: "Recurrent C-class activity from AR3451. Active region is in a favorable position for Earth-directed flares.",
      region: "AR3451", flareClass: "C", resolved: false,
    },
  ];
}

export function useSpaceWeather(): SpaceWeatherState {
  const fluxRef   = useRef(BASE);
  const stateRef  = useRef<"quiet"|"rising"|"peak"|"declining">("quiet");
  const ticksRef  = useRef(0);
  const targetRef = useRef(BASE);
  const prevKpRef = useRef(2.3);
  const prevBzRef = useRef(-2.1);
  const prevPfRef = useRef(1.2);

  const [data, setData]                         = useState<DataPoint[]>([]);
  const [currentClass, setCurrentClass]         = useState<FlareClass>("B");
  const [currentFlux, setCurrentFlux]           = useState(BASE);
  const [hardnessRatio, setHardnessRatio]       = useState(0.35);
  const [kpIndex, setKpIndex]                   = useState(2.3);
  const [kpHistory, setKpHistory]               = useState<KpPoint[]>([]);
  const [solarWindSpeed, setSolarWindSpeed]     = useState(420);
  const [solarWindDensity, setSolarWindDensity] = useState(5.2);
  const [bzComponent, setBzComponent]           = useState(-2.1);
  const [protonFlux, setProtonFlux]             = useState(1.2);
  const [solarWindHistory, setSolarWindHistory] = useState<SolarWindPoint[]>([]);
  const [catalogue, setCatalogue]               = useState<FlareEvent[]>([
    { id: "FL-2026-001", timestamp: "2026-06-28 10:47:00", class: "C", peakFlux: 4.5e-6, duration: 12, region: "AR3451", hardnessRatio: 0.42, cmeAssociated: false },
    { id: "FL-2026-002", timestamp: "2026-06-28 04:15:00", class: "M", peakFlux: 1.2e-5, duration: 25, region: "AR3448", hardnessRatio: 0.61, cmeAssociated: true  },
    { id: "FL-2026-003", timestamp: "2026-06-27 22:08:00", class: "B", peakFlux: 8.3e-7, duration: 8,  region: "AR3451", hardnessRatio: 0.29, cmeAssociated: false },
    { id: "FL-2026-004", timestamp: "2026-06-27 17:44:00", class: "C", peakFlux: 3.1e-6, duration: 15, region: "AR3455", hardnessRatio: 0.38, cmeAssociated: false },
    { id: "FL-2026-005", timestamp: "2026-06-27 11:22:00", class: "M", peakFlux: 2.8e-5, duration: 42, region: "AR3448", hardnessRatio: 0.72, cmeAssociated: true  },
    { id: "FL-2026-006", timestamp: "2026-06-27 06:55:00", class: "X", peakFlux: 1.5e-4, duration: 68, region: "AR3448", hardnessRatio: 0.88, cmeAssociated: true  },
    { id: "FL-2026-007", timestamp: "2026-06-26 20:33:00", class: "C", peakFlux: 5.7e-6, duration: 19, region: "AR3451", hardnessRatio: 0.44, cmeAssociated: false },
    { id: "FL-2026-008", timestamp: "2026-06-26 14:17:00", class: "B", peakFlux: 6.1e-7, duration: 6,  region: "AR3453", hardnessRatio: 0.22, cmeAssociated: false },
    { id: "FL-2026-009", timestamp: "2026-06-26 09:01:00", class: "M", peakFlux: 6.3e-5, duration: 55, region: "AR3448", hardnessRatio: 0.79, cmeAssociated: true  },
    { id: "FL-2026-010", timestamp: "2026-06-25 23:48:00", class: "C", peakFlux: 2.2e-6, duration: 10, region: "AR3451", hardnessRatio: 0.36, cmeAssociated: false },
  ]);
  const [classTransitions, setClassTransitions] = useState<ClassTransition[]>([]);
  const [cmeProbability, setCmeProbability]     = useState(23);
  const [alertHistory, setAlertHistory]         = useState<AlertEvent[]>(() => seedAlerts(Date.now()));

  const resolveAlert = useCallback((id: string) => {
    setAlertHistory(prev =>
      prev.map(a => a.id === id ? { ...a, resolved: true, resolvedAt: Date.now() } : a)
    );
  }, []);

  // Init historical buffers
  useEffect(() => {
    const now = Date.now();
    const initData: DataPoint[] = [];
    let f = BASE;
    for (let i = 100; i >= 0; i--) {
      f = Math.max(1e-9, f + (Math.random() - 0.48) * 0.03 * f);
      initData.push({ time: now - i * 5000, solexs: f, helios: f * (0.25 + Math.random() * 0.2) });
    }
    setData(initData);
    fluxRef.current = f;

    const initKp: KpPoint[] = [];
    let kp = 2;
    for (let i = 8; i >= 0; i--) {
      kp = Math.max(0, Math.min(9, kp + (Math.random() - 0.5) * 0.8));
      initKp.push({ time: now - i * 3 * 3600000, kp: +kp.toFixed(1), label: kpLabel(now - i * 3 * 3600000) });
    }
    setKpHistory(initKp);
    setKpIndex(+kp.toFixed(1));

    const initSW: SolarWindPoint[] = [];
    let sp = 420, bz = -2;
    for (let i = 60; i >= 0; i--) {
      sp = Math.max(280, Math.min(800, sp + (Math.random() - 0.5) * 10));
      bz = Math.max(-30, Math.min(30, bz + (Math.random() - 0.5) * 2));
      initSW.push({ time: now - i * 300000, speed: +sp.toFixed(0), density: +(5 + (Math.random() - 0.5) * 3).toFixed(1), bz: +bz.toFixed(1) });
    }
    setSolarWindHistory(initSW);
  }, []);

  // 5-second live updates
  useEffect(() => {
    if (data.length === 0) return;
    const id = setInterval(() => {
      const now = Date.now();

      // ── Flux state machine ──
      let f = fluxRef.current;
      if (stateRef.current === "quiet") {
        f = Math.max(1e-9, f + (Math.random() - 0.48) * 0.03 * f);
        if (Math.random() < 0.018) {
          stateRef.current  = "rising";
          ticksRef.current  = 0;
          targetRef.current = Math.min(5e-4, BASE * Math.pow(10, Math.random() * 2.8 + 0.4));
        }
      } else if (stateRef.current === "rising") {
        f += (targetRef.current - f) * 0.35;
        if (f >= targetRef.current * 0.93) { stateRef.current = "peak"; ticksRef.current = 0; }
      } else if (stateRef.current === "peak") {
        f = targetRef.current * (0.94 + Math.random() * 0.12);
        if (++ticksRef.current > 3) { stateRef.current = "declining"; ticksRef.current = 0; }
      } else {
        f *= 0.84;
        if (f < BASE * 1.8) { stateRef.current = "quiet"; f = BASE * (1 + (Math.random() - 0.5) * 0.1); }
      }
      fluxRef.current = f;

      const helios = f * (0.25 + Math.random() * 0.2);
      const hr = helios / f;
      const cls = flareClass(f);

      setCurrentFlux(f);
      setHardnessRatio(hr);
      setData(prev => { const n = [...prev, { time: now, solexs: f, helios }]; if (n.length > 120) n.shift(); return n; });

      // ── Class transitions + flare alerts ──
      setCurrentClass(prev => {
        if (prev !== cls) {
          setClassTransitions(ts => [{ id: `${now}`, time: now, fromClass: prev, toClass: cls, flux: f }, ...ts].slice(0, 30));

          // Generate flare alerts on upward class transitions
          if (stateRef.current === "peak") {
            let sev: AlertSeverity | null = null;
            let title = "";
            let msg   = "";
            const region = `AR${Math.floor(Math.random() * 12) + 3444}`;
            if (cls === "X") { sev = "CRITICAL"; title = `X-Class Solar Flare — ${region}`; msg = "Extreme X-class flare detected. Wide HF radio blackout. CME launch expected."; }
            else if (cls === "M") { sev = "ALERT"; title = `M-Class Solar Flare — ${region}`; msg = "Moderate-to-strong M-class event. HF fade R1–R2 possible. Monitor for CME."; }
            else if (cls === "C") { sev = "WARNING"; title = `C-Class Activity — ${region}`; msg = "C-class flare detected. Minor ionospheric disturbance. No blackout expected."; }

            if (sev) {
              const al: AlertEvent = { id: `AL-${now}`, time: now, type: "SOLAR_FLARE", severity: sev, title, message: msg, region, flareClass: cls, resolved: false };
              setAlertHistory(prev => [al, ...prev]);

              // Auto-add to catalogue
              const ev: FlareEvent = {
                id: `FL-${now}`, timestamp: new Date(now).toISOString().replace("T"," ").split(".")[0],
                class: cls, peakFlux: f, duration: Math.floor(Math.random() * 45) + 5,
                region, hardnessRatio: +hr.toFixed(3), cmeAssociated: cls === "X" || (cls === "M" && Math.random() > 0.5),
              };
              setCatalogue(c => [ev, ...c].slice(0, 50));

              // CME alert for X / some M
              if (cls === "X" || (cls === "M" && Math.random() > 0.6)) {
                const cme: AlertEvent = { id: `AL-CME-${now}`, time: now + 2 * 60000, type: "CME", severity: "WARNING", title: "CME Launch Likely", message: "Post-flare coronal mass ejection probable. LASCO imagery pending.", resolved: false };
                setAlertHistory(prev => [cme, ...prev]);
              }
            }
          }
        }
        return cls;
      });

      // ── Solar wind + Kp drift + derived alerts ──
      setSolarWindSpeed(s => +Math.max(280, Math.min(800, s + (Math.random() - 0.5) * 8)).toFixed(0));
      setSolarWindDensity(d => +Math.max(0.5, Math.min(30, d + (Math.random() - 0.5) * 0.4)).toFixed(1));
      setProtonFlux(p => {
        const nxt = +Math.max(0.1, Math.min(100, p + (Math.random() - 0.5) * 0.25)).toFixed(2);
        if (prevPfRef.current < 10 && nxt >= 10) {
          const al: AlertEvent = { id: `AL-PF-${now}`, time: now, type: "RADIATION", severity: "WATCH", title: "S1 Radiation Storm — Proton Flux ≥10 pfu", message: "Proton flux crossed S1 threshold. Polar high-frequency radio noise. Increased radiation dose for high-altitude flights.", resolved: false };
          setAlertHistory(prev => [al, ...prev]);
        }
        prevPfRef.current = nxt;
        return nxt;
      });

      setBzComponent(b => {
        const nxt = +Math.max(-30, Math.min(30, b + (Math.random() - 0.5) * 0.9)).toFixed(1);
        if (prevBzRef.current > -10 && nxt <= -10) {
          const al: AlertEvent = { id: `AL-BZ-${now}`, time: now, type: "GEOMAGNETIC", severity: "WATCH", title: "IMF Bz Strongly Southward", message: `IMF Bz reached ${nxt} nT. Sustained southward field may drive G1–G2 geomagnetic storm. Aurora possible at mid-latitudes.`, kp: kpIndex, resolved: false };
          setAlertHistory(prev => [al, ...prev]);
        }
        prevBzRef.current = nxt;
        return nxt;
      });

      setKpIndex(k => {
        const nxt = +Math.max(0, Math.min(9, k + (Math.random() - 0.5) * 0.08)).toFixed(1);
        if (prevKpRef.current < 5 && nxt >= 5) {
          const al: AlertEvent = { id: `AL-KP-${now}`, time: now, type: "GEOMAGNETIC", severity: "WARNING", title: "Geomagnetic Storm G1 — Kp ≥ 5", message: `Kp index reached ${nxt}. G1 geomagnetic storm in progress. Power grid fluctuations at high latitudes. Aurora visible to 60° latitude.`, kp: nxt, resolved: false };
          setAlertHistory(prev => [al, ...prev]);
        }
        prevKpRef.current = nxt;
        return nxt;
      });

      setCmeProbability(p => Math.round(Math.max(5, Math.min(95, p + (Math.random() - 0.5) * 1.5))));
      setSolarWindHistory(prev => {
        const last = prev[prev.length - 1] ?? { speed: 420, density: 5, bz: -2 };
        const pt: SolarWindPoint = { time: now, speed: +Math.max(280, Math.min(800, last.speed + (Math.random() - 0.5) * 8)).toFixed(0), density: +Math.max(0.5, Math.min(30, last.density + (Math.random() - 0.5) * 0.4)).toFixed(1), bz: +Math.max(-30, Math.min(30, last.bz + (Math.random() - 0.5) * 0.9)).toFixed(1) };
        const n = [...prev, pt]; if (n.length > 72) n.shift(); return n;
      });
    }, 5000);
    return () => clearInterval(id);
  }, [data.length, kpIndex]);

  return {
    data, currentClass, currentFlux, hardnessRatio,
    kpIndex, kpHistory, solarWindSpeed, solarWindDensity,
    bzComponent, protonFlux, solarWindHistory,
    catalogue, classTransitions, cmeProbability,
    alertHistory, resolveAlert,
  };
}
