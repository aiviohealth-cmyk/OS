import type { Metadata } from "next";
import { StaffList } from "@/components/screens/StaffList";

export const metadata: Metadata = {
  title: "Stammdaten - Mitarbeitende",
  description: "Mitarbeitendenverwaltung und Qualifikationen",
};

export default function StaffPage() {
  return <StaffList />;
}
