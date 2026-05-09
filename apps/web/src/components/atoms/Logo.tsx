interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
<<<<<<< HEAD
  return (
    <svg viewBox="0 0 120 50" aria-label="Aivio Health Logo" role="img" className={className}>
      <text
        textAnchor="middle"
        x="60"
        y="30"
        fontSize="28"
        fontWeight="700"
        fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        fill="#1538bf"
      >
        Aivio
      </text>
      <text
        textAnchor="middle"
        x="60"
        y="46"
        fontSize="10"
        fontWeight="500"
        fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        letterSpacing="3"
        fill="#9ca3af"
      >
        HEALTH
      </text>
    </svg>
  );
=======
  return <img src="/logo.png" alt="AIvio" style={{ height: "auto" }} className={className} />;
>>>>>>> develop
}
