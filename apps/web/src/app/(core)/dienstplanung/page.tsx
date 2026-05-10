import type { Metadata } from "next";
import { DienstplanungScreen } from "@/components/dienstplanung/DienstplanungScreen";

export const metadata: Metadata = {
  title: "Dienstplanung | Aivio Health",
};

export default function DienstplanungPage() {
  return <DienstplanungScreen />;
}
