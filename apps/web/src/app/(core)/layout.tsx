import { AppShell } from "@/components/organisms/AppShell";
import { SubTenantProvider } from "@/contexts/SubTenantContext";
import { TenantProvider } from "@/contexts/TenantContext";
import { DensityProvider } from "@/contexts/DensityContext";
import type { ReactNode } from "react";

export default function CoreLayout({ children }: { children: ReactNode }) {
  return (
    <TenantProvider>
      <SubTenantProvider>
        <DensityProvider>
          <AppShell>{children}</AppShell>
        </DensityProvider>
      </SubTenantProvider>
    </TenantProvider>
  );
}
