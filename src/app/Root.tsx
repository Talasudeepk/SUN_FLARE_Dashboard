import { Outlet } from "react-router";
import { Toaster } from "sonner";
import { useEffect } from "react";
import { SpaceWeatherProvider } from "./context/SpaceWeatherContext";

export function Root() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <SpaceWeatherProvider>
      <div className="min-h-screen bg-background text-foreground selection:bg-primary/30 selection:text-primary">
        <Outlet />
        <Toaster position="top-right" theme="dark" expand richColors />
      </div>
    </SpaceWeatherProvider>
  );
}
