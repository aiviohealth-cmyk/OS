import { UmsatzvorschauScreen } from "@/components/reporting/screens/UmsatzvorschauScreen";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Umsatzvorschau | Aivio Health",
};

export default function UmsatzvorschauPage() {
  return <UmsatzvorschauScreen />;
}
