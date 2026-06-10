import type React from "react";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "error" | "warning" | "info";
  size?: "sm" | "md";
}

export const Badge: React.FC<BadgeProps> = ({
  variant = "default",
  size = "md",
  className,
  children,
  ...props
}) => {
  const variantStyles = {
    default:
      "bg-gray-100 text-gray-900 dark:bg-[var(--surface-overlay)] dark:text-[var(--text-primary)]",
    success: "bg-success-100 text-success-900 dark:bg-success-900/20 dark:text-success-300",
    error: "bg-error-100 text-error-900 dark:bg-error-900/20 dark:text-error-300",
    warning: "bg-accent-100 text-accent-900 dark:bg-accent-900/20 dark:text-accent-300",
    info: "bg-primary-100 text-primary-900 dark:bg-primary-900/20 dark:text-primary-300",
  };

  const sizeStyles = {
    sm: "px-2 py-2 text-caption font-medium rounded-xs min-h-[44px]",
    md: "px-3 py-1.5 text-body font-medium rounded-sm",
  };

  return (
    <span
      className={`inline-flex items-center justify-center ${variantStyles[variant]} ${sizeStyles[size]} ${className ?? ""}`}
      {...props}
    >
      {children}
    </span>
  );
};

Badge.displayName = "Badge";
