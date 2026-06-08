"use client";

import * as React from "react";

export type DensityMode = "compact" | "comfortable" | "spacious";

interface DensityContextType {
  density: DensityMode;
  setDensity: (density: DensityMode) => void;
}

const DensityContext = React.createContext<DensityContextType | undefined>(undefined);

export function DensityProvider({ children }: { children: React.ReactNode }) {
  const [density, setDensity] = React.useState<DensityMode>("comfortable");

  React.useEffect(() => {
    const saved = localStorage.getItem("density-mode") as DensityMode;
    if (saved && ["compact", "comfortable", "spacious"].includes(saved)) {
      setDensity(saved);
    }
  }, []);

  React.useEffect(() => {
    localStorage.setItem("density-mode", density);
    document.documentElement.setAttribute("data-density", density);
  }, [density]);

  return (
    <DensityContext.Provider value={{ density, setDensity }}>{children}</DensityContext.Provider>
  );
}

export function useDensity() {
  const context = React.useContext(DensityContext);
  if (context === undefined) {
    throw new Error("useDensity must be used within a DensityProvider");
  }
  return context;
}
