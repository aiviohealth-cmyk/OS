import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ hoverable = false, interactive = false, className, children, ...props }, ref) => {
    const allClasses = [
      "rounded-md bg-white dark:bg-gray-900",
      hoverable ? "hover:shadow-md" : null,
      interactive ? "cursor-pointer transition-all hover:shadow-md" : null,
      className || "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div
        ref={ref}
        className={allClasses}
        style={{
          padding: "var(--space-5)",
          borderRadius: "var(--radius-kpi-card)",
          backgroundColor: "var(--surface-warm-1)",
          border: "1px solid var(--form-border)",
          boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.1)",
        }}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardHeader: React.FC<CardHeaderProps> = ({ className, children, ...props }) => {
  const allClasses = ["px-4 py-3 border-b", className || ""].filter(Boolean).join(" ");

  return (
    <div
      className={allClasses}
      style={{
        borderColor: "var(--form-border)",
      }}
      {...props}
    >
      {children}
    </div>
  );
};

CardHeader.displayName = "CardHeader";

interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardContent: React.FC<CardContentProps> = ({ className, children, ...props }) => {
  const allClasses = ["px-4 py-4", className || ""].filter(Boolean).join(" ");

  return (
    <div className={allClasses} {...props}>
      {children}
    </div>
  );
};

CardContent.displayName = "CardContent";

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardFooter: React.FC<CardFooterProps> = ({ className, children, ...props }) => {
  const allClasses = ["px-4 py-3 border-t", className || ""].filter(Boolean).join(" ");

  return (
    <div
      className={allClasses}
      style={{
        borderColor: "var(--form-border)",
      }}
      {...props}
    >
      {children}
    </div>
  );
};

CardFooter.displayName = "CardFooter";
