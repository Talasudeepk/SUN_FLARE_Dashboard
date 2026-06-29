import { createContext, useContext, type ReactNode } from "react";
import { useSpaceWeather, type SpaceWeatherState } from "../hooks/useSpaceWeather";

const Ctx = createContext<SpaceWeatherState | null>(null);

export function SpaceWeatherProvider({ children }: { children: ReactNode }) {
  const state = useSpaceWeather();
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export function useSW(): SpaceWeatherState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSW must be used inside SpaceWeatherProvider");
  return ctx;
}
