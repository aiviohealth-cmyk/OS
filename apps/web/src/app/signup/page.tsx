import { Logo } from "@/components/atoms/Logo";
import type { Metadata } from "next";
import { Suspense } from "react";
import SignupForm from "./SignupForm";

export const metadata: Metadata = {
  title: "Registrieren – Aivio Health",
};

export default function SignupPage() {
  return (
    <main
      className="min-h-screen bg-gray-50 flex flex-col items-center px-4 pb-8"
      style={{ paddingTop: "calc(24px + env(safe-area-inset-top, 0px))" }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center p-[10px] sm:p-2.5">
          <Logo className="w-full max-w-[280px]" />
        </div>

        <Suspense
          fallback={
            <div className="h-64 bg-white rounded-2xl border border-gray-200 animate-pulse" />
          }
        >
          <SignupForm />
        </Suspense>

        <p className="text-center text-xs text-gray-400 mt-6">
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    </main>
  );
}
