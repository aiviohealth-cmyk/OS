"use client";

import * as React from "react";

export type DensityMode = "compact" | "comfortable" | "spacious";

interface DensityContextType {
  density: DensityMode;
  setDensity: (density: DensityMode) => void;
  isMobile: boolean;
}

const DensityContext = React.createContext<DensityContextType | undefined>(undefined);

export function DensityProvider({ children }: { children: React.ReactNode }) {
  const [density, setDensity] = React.useState<DensityMode>("comfortable");
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => window.innerWidth <= 768;
    setIsMobile(checkMobile());

    const handleChange = () => {
      const mobile = checkMobile();
      setIsMobile(mobile);
      if (mobile) {
        document.documentElement.setAttribute("data-density", "spacious");
        localStorage.removeItem("density-mode");
      } else {
        const saved = localStorage.getItem("density-mode") as DensityMode;
        if (saved && ["compact", "comfortable", "spacious"].includes(saved)) {
          setDensity(saved);
          document.documentElement.setAttribute("data-density", saved);
        }
      }
    };

    window.addEventListener("resize", handleChange);
    return () => window.removeEventListener("resize", handleChange);
  }, []);

  React.useEffect(() => {
    if (isMobile) {
      document.documentElement.setAttribute("data-density", "spacious");
      localStorage.removeItem("density-mode");
    } else {
      localStorage.setItem("density-mode", density);
      document.documentElement.setAttribute("data-density", density);
    }
  }, [density, isMobile]);

  return (
    <DensityContext.Provider value={{ density, setDensity, isMobile }}>
      {children}
    </DensityContext.Provider>
  );
}

export function useDensity() {
  const context = React.useContext(DensityContext);
  if (context === undefined) {
    throw new Error("useDensity must be used within a DensityProvider");
  }
  return context;
}
