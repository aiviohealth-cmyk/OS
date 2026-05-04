interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <img
      src="/logo.png"
      alt="AIvio Healthcare Pflegedienste"
      style={{ height: "auto" }}
      className={className}
    />
  );
}
