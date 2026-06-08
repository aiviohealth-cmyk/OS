interface LogoProps {
  className?: string;
  variant?: "app" | "product";
}

export function Logo({ className, variant = "product" }: LogoProps) {
  return (
    <img
      src="/logo.png"
      alt="AIvio care"
      style={{ width: "auto", minWidth: "80px" }}
      className={className}
    />
  );
}
