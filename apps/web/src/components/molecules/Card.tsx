import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ hoverable = false, interactive = false, className, children, ...props }, ref) => {
    const baseClasses = `
      rounded-lg bg-white dark:bg-gray-900
      ${hoverable ? "hover:shadow-md hover:bg-[var(--brand-mist)]" : ""}
      ${interactive ? "cursor-pointer transition-all hover:shadow-md hover:bg-[var(--brand-mist)]" : ""}
      ${className || ""}
    `.trim();

    return (
      <div
        ref={ref}
        className={baseClasses}
        style={{
          padding: "var(--space-kpi-padding, 1rem)",
          borderRadius: "var(--radius-kpi-card, 8px)",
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
  return (
    <div
      className={`px-4 py-3 border-b ${className}`}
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
  return (
    <div className={`px-4 py-4 ${className}`} {...props}>
      {children}
    </div>
  );
};

CardContent.displayName = "CardContent";

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardFooter: React.FC<CardFooterProps> = ({ className, children, ...props }) => {
  return (
    <div
      className={`px-4 py-3 border-t ${className}`}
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
