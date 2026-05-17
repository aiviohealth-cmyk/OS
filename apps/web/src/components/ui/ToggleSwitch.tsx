"use client";

import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";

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
      <SwitchPrimitives.Root
        id={id}
        disabled={disabled}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={`relative h-6 w-12 rounded-full transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
          checked ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <SwitchPrimitives.Thumb className="pointer-events-none absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out data-[state=checked]:translate-x-6 data-[state=unchecked]:translate-x-0" />
      </SwitchPrimitives.Root>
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
