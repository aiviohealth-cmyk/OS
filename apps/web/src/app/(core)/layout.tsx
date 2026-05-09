import type { ReactNode } from "react";
import { AppShell } from "@/components/organisms/AppShell";
<<<<<<< HEAD

export default function CoreLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
=======
import { TenantProvider } from "@/contexts/TenantContext";

export default function CoreLayout({ children }: { children: ReactNode }) {
  return (
    <TenantProvider>
      <AppShell>{children}</AppShell>
    </TenantProvider>
  );
>>>>>>> develop
}
