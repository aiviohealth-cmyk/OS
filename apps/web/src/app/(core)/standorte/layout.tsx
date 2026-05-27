"use client";

import StandortSelector from "@/components/organismen/StandortSelector";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { usePathname } from "next/navigation";

export default function StandorteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { subTenants } = useSubTenant();
  const pathname = usePathname();
  const hideSelector = pathname?.includes("/nutzerverwaltung");

  return (
    <div className="flex flex-col h-full">
      {subTenants.length > 1 && !hideSelector && (
        <div className="p-4 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
          <StandortSelector />
        </div>
      )}
      <div className="flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}
