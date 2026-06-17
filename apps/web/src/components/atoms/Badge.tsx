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
    success: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200",
    error: "bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200",
    warning: "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200",
    info: "bg-info-100 text-info-800 dark:bg-info-900 dark:text-info-200",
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
