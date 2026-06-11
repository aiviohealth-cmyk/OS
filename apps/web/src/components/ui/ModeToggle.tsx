"use client";

import * as React from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { ToggleSwitch } from "./ToggleSwitch";

export interface ModeToggleProps {
  className?: string;
}

export function ModeToggle({ className }: ModeToggleProps) {
  const { theme, setTheme } = useTheme();

  const handleThemeChange = (checked: boolean) => {
    setTheme(checked ? "dark" : "light");
  };

  return (
    <ToggleSwitch
      checked={theme === "dark"}
      onCheckedChange={handleThemeChange}
      label="Dunkler Modus"
      id="mode-toggle"
    />
  );
}
