import Image from "next/image";

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <Image
      src="/logo.png"
      alt="AIvio Healthcare Pflegedienste"
      width={300}
      height={150}
      className={className}
      priority
    />
  );
}
