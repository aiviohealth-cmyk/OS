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
  const [density, setDensityState] = React.useState<DensityMode>("comfortable");
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => window.innerWidth <= 768;
    const saved = localStorage.getItem("density-mode");

    if (typeof window !== "undefined") {
      const onMobile = checkMobile();
      setIsMobile(onMobile);

      if (onMobile) {
        setDensityState("spacious");
      } else if (
        saved &&
        (saved === "compact" || saved === "comfortable" || saved === "spacious")
      ) {
        setDensityState(saved);
      }
    }

    const handleResize = () => {
      const nowMobile = checkMobile();
      setIsMobile(nowMobile);
      if (nowMobile) {
        setDensityState("spacious");
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  React.useEffect(() => {
    if (isMobile) return;
    localStorage.setItem("density-mode", density);
    document.documentElement.setAttribute("data-density", density);
  }, [density, isMobile]);

  React.useEffect(() => {
    if (!isMobile) return;
    document.documentElement.setAttribute("data-density", "spacious");
  }, [isMobile]);

  const setDensity = (newDensity: DensityMode) => {
    if (isMobile) return;
    setDensityState(newDensity);
  };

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
