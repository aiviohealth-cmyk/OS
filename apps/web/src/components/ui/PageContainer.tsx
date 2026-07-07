import type { HTMLAttributes } from "react";

export interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "reading" | "full-bleed";
}

export function PageContainer({
  variant = "reading",
  className,
  children,
  ...rest
}: PageContainerProps) {
  const capVar = variant === "full-bleed" ? "var(--content-max-wide)" : "var(--content-max)";

  return (
    <div
      className={`px-4 sm:px-6 md:px-8 ${className ?? ""}`}
      style={{ maxWidth: capVar, marginInline: "auto", width: "100%" }}
      {...rest}
    >
      {children}
    </div>
  );
}
