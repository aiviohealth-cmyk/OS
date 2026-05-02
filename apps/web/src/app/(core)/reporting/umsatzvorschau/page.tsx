import type { Metadata } from "next";
import { UmsatzvorschauScreen } from "@/components/reporting/screens/UmsatzvorschauScreen";

export const metadata: Metadata = {
  title: "Umsatzvorschau | Aivio Health",
};

export default function UmsatzvorschauPage() {
  return <UmsatzvorschauScreen />;
}
