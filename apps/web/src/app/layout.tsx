import type { Metadata } from "next";
import "../globals.css";
import { SessionExpiredModal } from "@/components/molecules/SessionExpiredModal";
import { ReactQueryProvider } from "@/components/providers/ReactQueryProvider";
import { TrialBanner } from "@/components/molecules/TrialBanner";
import { PaymentGate } from "@/components/molecules/PaymentGate";

export const metadata: Metadata = {
  title: "AIvio",
  description: "Ambulante Pflege – digitalisiert.",
  viewport:
    "width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="theme-color" content="#2563EB" />
      </head>
      <body className="bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50">
        <ReactQueryProvider>
          <TrialBanner />
          {children}
          <SessionExpiredModal />
          <PaymentGate />
        </ReactQueryProvider>
      </body>
    </html>
  );
}
