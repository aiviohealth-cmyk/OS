interface LogoProps {
  className?: string;
  variant?: "app" | "product";
}

export function Logo({ className, variant = "product" }: LogoProps) {
  const isDark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const src = isDark
    ? "/logo/orai-care-horizontal-dark.svg"
    : "/logo/orai-care-horizontal-light.svg";

  return (
    <img
      src={src}
      alt="Orai care"
      style={{ width: "auto", minWidth: "80px" }}
      className={className}
    />
  );
}
