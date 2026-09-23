import { AppShell } from "@/components/organisms/AppShell";
import { SubTenantProvider } from "@/contexts/SubTenantContext";
import { TenantProvider } from "@/contexts/TenantContext";
import { DensityProvider } from "@/contexts/DensityContext";
import { KIAssistantProvider } from "@/components/ai/KIAssistantContext";
import { KIAssistantPanel } from "@/components/ai/KIAssistantPanel";
import { AiChatProvider } from "@/components/ai/AiChatContext";
import { AiChatPanel } from "@/components/ai/AiChatPanel";
import { AiFab } from "@/components/ai/AiFab";
import type { ReactNode } from "react";

export default function CoreLayout({ children }: { children: ReactNode }) {
  return (
    <TenantProvider>
      <SubTenantProvider>
        <DensityProvider>
          <KIAssistantProvider>
            <AiChatProvider>
              <AppShell>{children}</AppShell>
              <KIAssistantPanel />
              <AiChatPanel />
              <AiFab />
            </AiChatProvider>
          </KIAssistantProvider>
        </DensityProvider>
      </SubTenantProvider>
    </TenantProvider>
  );
}
