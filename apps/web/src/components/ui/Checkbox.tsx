"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  id?: string;
  className?: string;
}

export function Checkbox({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  id,
  className = "",
}: CheckboxProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <CheckboxPrimitive.Root
        id={id}
        disabled={disabled}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={`h-[44px] w-[44px] flex items-center justify-center rounded transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
          checked
            ? "bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700"
            : "bg-white border-2 border-slate-300 hover:border-blue-500 dark:bg-slate-800 dark:border-slate-600 dark:hover:border-blue-500"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <CheckboxPrimitive.Indicator className="text-white">
          <Check className="h-6 w-6" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label && (
        <label
          htmlFor={id}
          className={`text-sm font-medium transition-colors ${
            disabled
              ? "text-gray-400 cursor-not-allowed"
              : "text-gray-700 dark:text-gray-300 cursor-pointer"
          }`}
        >
          {label}
        </label>
      )}
    </div>
  );
}
