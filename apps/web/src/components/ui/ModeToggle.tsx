"use client";

import * as React from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { ToggleSwitch } from "./ToggleSwitch";

export function ModeToggle() {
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
