import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      fullWidth = false,
      disabled,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles = [
      "inline-flex items-center justify-center",
      "font-medium rounded-md transition-colors",
      "disabled:opacity-disabled disabled:cursor-not-allowed",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-ink)]",
    ];

    const variantStyles: Record<string, string> = {
      primary:
        "bg-[var(--brand-ink)] text-white hover:bg-[var(--brand-slate)] active:bg-[var(--brand-slate)] dark:bg-[var(--brand-ink)] dark:hover:bg-[var(--brand-slate)]",
      secondary:
        "bg-white text-gray-900 border border-[1.5px] border-[--gray-300] hover:bg-gray-50 active:bg-gray-100 dark:bg-gray-800 dark:text-gray-50 dark:hover:bg-gray-700 dark:border-gray-600",
      danger:
        "bg-[var(--color-danger)] text-white hover:bg-red-700 active:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500",
      ghost:
        "bg-transparent text-gray-900 hover:bg-gray-100 active:bg-gray-200 dark:text-gray-50 dark:hover:bg-gray-800",
    };

    const sizeStyles = {
      sm: "min-h-[44px] px-3 text-caption",
      md: "min-h-[44px] px-4 text-body",
      lg: "h-12 px-6 text-body-lg",
    };

    const allClasses = [
      ...baseStyles,
      variantStyles[variant],
      sizeStyles[size],
      fullWidth ? "w-full" : null,
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <button ref={ref} disabled={disabled || isLoading} className={allClasses} {...props}>
        {isLoading ? (
          <>
            <svg className="mr-2 h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            Loading...
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
