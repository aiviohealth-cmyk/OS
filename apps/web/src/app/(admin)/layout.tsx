"use client";

import { redirect } from "next/navigation";
import { getStoredUser, ROLES } from "@/lib/auth";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const user = getStoredUser();
  const pathname = usePathname();

  if (!user || user.role !== ROLES.SUPER_ADMIN) {
    redirect("/dashboard");
  }

  const isActive = (path: string) => pathname === path;

  return (
    <div className="min-h-screen bg-surface-warm-1">
      <header className="border-b border-brand-mist bg-white">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-xl font-semibold text-brand-ink">
            Admin Panel — Zentrale Verzeichnisse
          </h1>
        </div>
      </header>
      <nav className="border-b border-brand-mist bg-white">
        <div className="container mx-auto px-4">
          <ul className="flex gap-1">
            <li>
              <Link
                href="/admin/gkv"
                className={`inline-block px-4 py-3 rounded-t transition-colors ${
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
                className={`inline-block px-4 py-3 rounded-t transition-colors ${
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
                className={`inline-block px-4 py-3 rounded-t transition-colors ${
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
