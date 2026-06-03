"use client";

import React from "react";

interface AIButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "border";
  className?: string;
}

export const AIButton = React.forwardRef<HTMLButtonElement, AIButtonProps>(
  ({ children, size = "md", variant = "default", className = "", ...props }, ref) => {
    const sizeStyles = {
      sm: "px-3 py-1 text-xs",
      md: "px-4 py-2 text-sm",
      lg: "px-6 py-3 text-base",
    };

    const variantClass = variant === "border" ? "btn-ai--border" : "btn-ai";

    return (
      <button
        ref={ref}
        className={`${variantClass} inline-flex items-center justify-center font-semibold rounded-md transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink ${className} ${sizeStyles[size]}`}
        {...props}
      >
        <span className="btn-inner">{children}</span>
      </button>
    );
  }
);

AIButton.displayName = "AIButton";
