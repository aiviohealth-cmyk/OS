import type { ReactNode } from "react";
import { AppShell } from "@/components/organisms/AppShell";
import { TenantProvider } from "@/contexts/TenantContext";
import { SubTenantProvider } from "@/contexts/SubTenantContext";

export default function CoreLayout({ children }: { children: ReactNode }) {
  return (
    <TenantProvider>
      <SubTenantProvider>
        <AppShell>{children}</AppShell>
      </SubTenantProvider>
    </TenantProvider>
  );
}
