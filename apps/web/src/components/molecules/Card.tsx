import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ hoverable = false, interactive = false, className, children, ...props }, ref) => {
    const allClasses = [
      "rounded-xl bg-white dark:bg-gray-900 shadow-sm border border-gray-200 dark:border-gray-700",
      hoverable ? "hover:shadow-md" : null,
      interactive ? "cursor-pointer" : null,
      className || "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div ref={ref} className={allClasses} {...props}>
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}

export const CardHeader: React.FC<CardHeaderProps> = ({ className, children, ...props }) => {
  const allClasses = ["px-4 py-3 border-b border-gray-200 dark:border-gray-700", className || ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={allClasses} {...props}>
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
  const allClasses = ["px-4 py-3 border-t border-gray-200 dark:border-gray-700", className || ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={allClasses} {...props}>
      {children}
    </div>
  );
};

CardFooter.displayName = "CardFooter";
