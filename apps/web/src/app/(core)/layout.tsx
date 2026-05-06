import type { ReactNode } from "react";
import { AppShell } from "@/components/organisms/AppShell";

export default function CoreLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
