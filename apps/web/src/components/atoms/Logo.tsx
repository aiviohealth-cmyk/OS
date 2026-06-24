interface LogoProps {
  className?: string;
  variant?: "app" | "product";
}

export function Logo({ className, variant = "product" }: LogoProps) {
  const isDark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");

  const logoSrc = isDark ? "/logo/orai-logo-dark.svg" : "/logo/orai-logo-light.svg";

  return (
    <img
      src={logoSrc}
      alt="Orai care"
      style={{ width: "auto", minWidth: "80px" }}
      className={className}
    />
  );
}
