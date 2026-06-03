interface LogoProps {
  className?: string;
  variant?: "app" | "product";
}

const LOGO_URLS: Record<string, string> = {
  app: "/logo.png",
  product: "/logo.png",
};

export function Logo({ className, variant = "product" }: LogoProps) {
  const logoUrl = LOGO_URLS[variant] || LOGO_URLS.product;
  return (
    <img
      src={logoUrl}
      alt="AIvio care"
      style={{ height: "auto", width: "auto", minWidth: "80px" }}
      className={className}
    />
  );
}
