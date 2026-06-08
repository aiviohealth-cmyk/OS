import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import { PaymentGate } from "@/components/molecules/PaymentGate";
import { SessionExpiredModal } from "@/components/molecules/SessionExpiredModal";
import { TrialBanner } from "@/components/molecules/TrialBanner";
import { ReactQueryProvider } from "@/components/providers/ReactQueryProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { DensityProvider } from "@/contexts/DensityContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AIvio",
  description: "Ambulante Pflege – digitalisiert.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16" },
      { url: "/favicon-32x32.png", sizes: "32x32" },
      { url: "/favicon-48x48.png", sizes: "48x48" },
    ],
    apple: "/apple-touch-icon-180x180.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning className={inter.variable}>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="var(--brand-ink)" />
      </head>
      <body className={`${inter.className} bg-white text-gray-900`}>
        <ThemeProvider>
          <ReactQueryProvider>
            <DensityProvider>
              <TrialBanner />
              {children}
              <SessionExpiredModal />
              <PaymentGate />
            </DensityProvider>
          </ReactQueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
