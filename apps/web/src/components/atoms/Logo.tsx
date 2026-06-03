interface LogoProps {
  className?: string;
  variant?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <img
      src="https://aivio.health/brand/logo.png"
      alt="AIvio care"
      style={{ height: "auto" }}
      className={className}
    />
  );
}
