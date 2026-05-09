import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ error, label, helperText, className, ...props }, ref) => {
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
        <input
          ref={ref}
          className={`
            w-full px-3 py-2 text-body rounded-md border
            border-slate-300 dark:border-slate-700
            bg-white dark:bg-slate-900
            text-slate-900 dark:text-slate-50
            placeholder-slate-500 dark:placeholder-slate-400
            focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
            disabled:opacity-disabled disabled:cursor-not-allowed
            transition-colors
            ${error ? "border-error-500 focus:ring-error-500" : ""}
            ${className}
          `}
          {...props}
        />
        {error && (
          <p className="text-caption text-error-600 dark:text-error-400 mt-1">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";
