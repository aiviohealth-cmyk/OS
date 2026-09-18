"use client";

import { redirect } from "next/navigation";
import { ROLES } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-warm-1 flex items-center justify-center">
        <p className="text-brand-slate">Lade...</p>
      </div>
    );
  }

  if (!user || user.role !== ROLES.SUPER_ADMIN) {
    redirect("/dashboard");
  }

  const isActive = (path: string) => pathname === path;

  return (
    <div className="min-h-screen bg-surface-warm-1">
      <header className="border-b border-brand-mist bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-brand-ink">
            Admin Panel — Zentrale Verzeichnisse
          </h1>
          <Link
            href="/dashboard"
            className="inline-flex items-center min-h-[44px] px-3 py-2 text-sm text-brand-ink hover:text-brand-slate transition-colors"
          >
            ← Zurück zum Dashboard
          </Link>
        </div>
      </header>
      <nav className="border-b border-brand-mist bg-white">
        <div className="container mx-auto px-4">
          <ul className="flex gap-1 overflow-x-auto">
            <li>
              <Link
                href="/admin/gkv"
                aria-current={isActive("/admin/gkv") ? "page" : undefined}
                className={`inline-block px-4 py-3 rounded-t transition-colors whitespace-nowrap ${
                  isActive("/admin/gkv")
                    ? "bg-brand-mist font-semibold text-brand-ink"
                    : "text-brand-ink hover:bg-brand-mist"
                }`}
              >
                GKV-Verzeichnis
              </Link>
            </li>
            <li>
              <Link
                href="/admin/arzte"
                aria-current={isActive("/admin/arzte") ? "page" : undefined}
                className={`inline-block px-4 py-3 rounded-t transition-colors whitespace-nowrap ${
                  isActive("/admin/arzte")
                    ? "bg-brand-mist font-semibold text-brand-ink"
                    : "text-brand-ink hover:bg-brand-mist"
                }`}
              >
                Ärzte-Verzeichnis
              </Link>
            </li>
            <li>
              <Link
                href="/admin/icd10"
                aria-current={isActive("/admin/icd10") ? "page" : undefined}
                className={`inline-block px-4 py-3 rounded-t transition-colors whitespace-nowrap ${
                  isActive("/admin/icd10")
                    ? "bg-brand-mist font-semibold text-brand-ink"
                    : "text-brand-ink hover:bg-brand-mist"
                }`}
              >
                ICD-10 Codes
              </Link>
            </li>
          </ul>
        </div>
      </nav>
      <main className="container mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
