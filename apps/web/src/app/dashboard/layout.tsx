import { type ReactNode } from "react";
import { AppShell } from "@/components/organisms/AppShell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
