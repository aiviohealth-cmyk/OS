"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import * as React from "react";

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
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <CheckboxPrimitive.Root
        id={id}
        disabled={disabled}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={`h-[44px] w-[44px] flex items-center justify-center rounded transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 ${
          checked
            ? "bg-brand-ink hover:bg-brand-slate dark:bg-brand-ink dark:hover:bg-brand-slate"
            : "bg-white border-2 border-gray-300 hover:border-brand-ink dark:bg-gray-800 dark:border-gray-600 dark:hover:border-brand-ink"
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
