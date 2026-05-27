import { AppShell } from "@/components/organisms/AppShell";
import { SubTenantProvider } from "@/contexts/SubTenantContext";
import { TenantProvider } from "@/contexts/TenantContext";
import type { ReactNode } from "react";

export default function CoreLayout({ children }: { children: ReactNode }) {
  return (
    <TenantProvider>
      <SubTenantProvider>
        <AppShell>{children}</AppShell>
      </SubTenantProvider>
    </TenantProvider>
  );
}
