import { twMerge } from "tailwind-merge";

export interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
}

export function PageContainer({
  children,
  className,
  wide = false,
}: PageContainerProps) {
  return (
    <div
      className={twMerge(
        "container-safe",
        wide ? "max-w-content-wide" : "max-w-content",
        "mx-auto w-full",
        className,
      )}
    >
      {children}
    </div>
  );
}
