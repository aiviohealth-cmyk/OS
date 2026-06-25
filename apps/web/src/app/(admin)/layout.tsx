"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getStoredUser, ROLES } from "@/lib/auth";
import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    if (!user || user.role !== ROLES.SUPER_ADMIN) {
      router.replace("/dashboard");
    } else {
      setAuthorized(true);
    }
  }, [router]);

  if (!authorized) return null;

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
                className="inline-block px-4 py-3 text-brand-ink hover:bg-brand-mist rounded-t data-[active]:bg-brand-mist data-[active]:font-semibold"
              >
                GKV-Verzeichnis
              </Link>
            </li>
            <li>
              <Link
                href="/admin/arzte"
                className="inline-block px-4 py-3 text-brand-ink hover:bg-brand-mist rounded-t data-[active]:bg-brand-mist data-[active]:font-semibold"
              >
                Ärzte-Verzeichnis
              </Link>
            </li>
            <li>
              <Link
                href="/admin/icd10"
                className="inline-block px-4 py-3 text-brand-ink hover:bg-brand-mist rounded-t data-[active]:bg-brand-mist data-[active]:font-semibold"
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
