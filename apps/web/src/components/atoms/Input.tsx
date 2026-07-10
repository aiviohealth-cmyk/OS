import React from "react";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ error, label, helperText, className, type, value, onChange, ...props }, ref) => {
    if (type === "date") {
      return (
        <OraiDatePicker
          label={label}
          value={value ? new Date(value as string) : undefined}
          onChange={(date) => {
            if (onChange && date) {
              const syntheticEvent = {
                target: { value: date.toISOString().split("T")[0] },
              } as React.ChangeEvent<HTMLInputElement>;
              onChange(syntheticEvent);
            }
          }}
          error={error}
        />
      );
    }

    const resolvedClassName = [
      "w-full px-3 h-9 rounded-md border",
      "bg-white dark:bg-gray-900",
      "text-gray-900 dark:text-gray-50",
      "placeholder-gray-400 dark:placeholder-gray-500",
      "focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent",
      "disabled:opacity-50 disabled:cursor-not-allowed",
      "transition-colors",
      className || "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={props.id}
            className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          type={type}
          className={resolvedClassName}
          style={{
            borderColor: error ? "var(--color-danger)" : "var(--form-border)",
            backgroundColor: "var(--form-bg)",
            color: "var(--form-text)",
            borderRadius: "6px",
            boxShadow: error ? "0 0 0 2px var(--color-danger)" : "0 0 0 2px transparent",
          }}
          value={value}
          onChange={onChange}
          {...props}
        />
        {error && <p className="text-caption text-error-600 dark:text-error-400 mt-1">{error}</p>}
        {helperText && !error && (
          <p className="text-caption text-gray-600 dark:text-gray-400 mt-1">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
