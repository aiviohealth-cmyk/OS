import { StaffList } from "@/components/screens/StaffList";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Stammdaten - Mitarbeitende",
  description: "Mitarbeitendenverwaltung und Qualifikationen",
};

export default function StaffPage() {
  return <StaffList />;
}
