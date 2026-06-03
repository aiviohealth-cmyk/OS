"use client";

import * as SwitchPrimitives from "@radix-ui/react-switch";
import * as React from "react";

export interface ToggleSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  id?: string;
  className?: string;
}

export function ToggleSwitch({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  id,
  className = "",
}: ToggleSwitchProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div style={{ padding: "10px 0" }}>
        <SwitchPrimitives.Root
          id={id}
          disabled={disabled}
          checked={checked}
          onCheckedChange={onCheckedChange}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
          style={{
            position: "relative",
            display: "inline-flex",
            flexShrink: 0,
            width: "48px",
            height: "24px",
            borderRadius: "9999px",
            border: "none",
            cursor: disabled ? "not-allowed" : "pointer",
            opacity: disabled ? 0.5 : 1,
            backgroundColor: checked ? "var(--toggle-track-on)" : "var(--toggle-track-off)",
            transition: "background-color 200ms ease-in-out",
          }}
        >
          <SwitchPrimitives.Thumb
            style={{
              display: "block",
              position: "absolute",
              top: "2px",
              left: "2px",
              width: "20px",
              height: "20px",
              borderRadius: "9999px",
              backgroundColor: checked
                ? "var(--toggle-thumb-on, #ffffff)"
                : "var(--toggle-thumb-off, #ffffff)",
              boxShadow: "0 1px 3px 0 rgba(0,0,0,0.25)",
              transform: checked ? "translateX(24px)" : "translateX(0)",
              transition: "transform 200ms ease, background-color 200ms ease",
              pointerEvents: "none",
            }}
          />
        </SwitchPrimitives.Root>
      </div>
      {label && (
        <label
          htmlFor={id}
          className={`text-sm font-medium ${disabled ? "text-gray-400 cursor-not-allowed" : "text-gray-700 cursor-pointer"}`}
        >
          {label}
        </label>
      )}
    </div>
  );
}
