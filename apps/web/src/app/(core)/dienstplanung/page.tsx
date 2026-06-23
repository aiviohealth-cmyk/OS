import { DienstplanungScreen } from "@/components/dienstplanung/DienstplanungScreen";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dienstplanung | Orai Health",
};

export default function DienstplanungPage() {
  return <DienstplanungScreen />;
}
