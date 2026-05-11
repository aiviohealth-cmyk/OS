import React from "react";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  onValueChange?: (value: string) => void;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className, onValueChange, onChange, children, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      onChange?.(e);
      onValueChange?.(e.target.value);
    };

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={props.id}
            className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          className={`
            w-full px-3 py-2 text-body rounded-md border
            border-slate-300 dark:border-slate-700
            bg-white dark:bg-slate-900
            text-slate-900 dark:text-slate-50
            focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
            disabled:opacity-disabled disabled:cursor-not-allowed
            transition-colors
            ${error ? "border-error-500 focus:ring-error-500" : ""}
            ${className ?? ""}
          `}
          onChange={handleChange}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-caption text-error-600 dark:text-error-400 mt-1">{error}</p>}
      </div>
    );
  }
);

Select.displayName = "Select";
