interface LogoProps {
  className?: string;
  variant?: "app" | "product";
}

const LOGO_URLS: Record<string, string> = {
  app: "/api/attachments/a75503f9-b7f2-47ad-a180-ff9fe0b7a3d8/content",
  product: "/api/attachments/139f0384-e340-4fa9-a725-764b781ce12b/content",
};

export function Logo({ className, variant = "product" }: LogoProps) {
  const logoUrl = LOGO_URLS[variant] || LOGO_URLS.product;
  return (
    <img
      src={logoUrl}
      alt="AIvio care"
      style={{ height: "auto", width: "auto" }}
      className={className}
    />
  );
}
