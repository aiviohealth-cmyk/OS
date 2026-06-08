interface LogoProps {
  className?: string;
  variant?: "app" | "product";
}

const LOGO_ATTACHMENT_ID = "139f0384-e340-4fa9-a725-764b781ce12b";

export function Logo({ className, variant = "product" }: LogoProps) {
  const logoUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/attachments/${LOGO_ATTACHMENT_ID}/content`;
  return (
    <img
      src={logoUrl}
      alt="AIvio care"
      style={{ height: "auto", width: "auto", minWidth: "80px" }}
      className={className}
    />
  );
}
