import type { Metadata } from "next";
import { Suspense } from "react";
import SignupForm from "./SignupForm";

export const metadata: Metadata = {
  title: "Registrieren – Aivio Health",
};

export default function SignupPage() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-8">
      <Suspense>
        <SignupForm />
      </Suspense>
    </main>
  );
}
