interface LogoProps {
  className?: string;
  variant?: string;
}

export function Logo({ className }: LogoProps) {
  return <img src="/logo.png" alt="AIvio" style={{ height: "auto" }} className={className} />;
}
