interface LogoProps {
  className?: string;
  variant?: "app" | "product";
}

const LOGO_ATTACHMENT_ID = "139f0384-e340-4fa9-a725-764b781ce12b";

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
