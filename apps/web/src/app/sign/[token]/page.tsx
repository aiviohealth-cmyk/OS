import type { Metadata } from "next";
import SignPageClient from "./SignPageClient";

export const metadata: Metadata = {
  title: "Unterschrift – Orai care",
  robots: "noindex, nofollow",
};

export default async function SignPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <SignPageClient token={token} />;
}
