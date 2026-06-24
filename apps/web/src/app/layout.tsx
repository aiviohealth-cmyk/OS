import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "../globals.css";
import { PaymentGate } from "@/components/molecules/PaymentGate";
import { SessionExpiredModal } from "@/components/molecules/SessionExpiredModal";
import { TrialBanner } from "@/components/molecules/TrialBanner";
import { ReactQueryProvider } from "@/components/providers/ReactQueryProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Toaster } from "@/components/ui/Toaster";
import { DensityProvider } from "@/contexts/DensityContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Orai care",
  description: "Pflegedokumentation, neu gedacht — mit KI.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Orai care",
    description: "Pflegedokumentation, neu gedacht — mit KI.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning className={inter.variable}>
      <head>
        {/* FOUC prevention: apply stored theme before first paint */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: intentional inline script for FOUC prevention
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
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
              <Toaster />
            </DensityProvider>
          </ReactQueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
