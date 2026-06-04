"use client";

import { OfflineIndicator } from "@/components/offline-indicator";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RiskBanner } from "@/components/tours/RiskBanner";
import {
  ArrowLeft,
  BarChart2,
  ClipboardList,
  FileEdit,
  FlaskConical,
  Bandage,
  FileText,
  Pill,
} from "lucide-react";

const TABS = [
  { id: "vitals", label: "Vitals", href: (id: string) => `/doku/${id}/vitals` },
  { id: "sis", label: "SIS", href: (id: string) => `/doku/${id}/sis` },
  {
    id: "care-plan",
    label: "Maßnahmen",
    href: (id: string) => `/doku/${id}/care-plan`,
  },
  {
    id: "expert",
    label: "Expertenstandards",
    href: (id: string) => `/doku/${id}/expert/DEKUBITUS`,
  },
  { id: "wounds", label: "Wunden", href: (id: string) => `/doku/${id}/wounds` },
  {
    id: "visit-notes",
    label: "Visit Notes",
    href: (id: string) => `/doku/${id}/visit-notes/new`,
  },
  {
    id: "medication",
    label: "Medikamente",
    href: (id: string) => `/doku/${id}/medication`,
  },
] as const;

export default function PatientDokuPage() {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const patientId = params?.patientId as string;
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const activeTab = TABS.find((t) => pathname.includes(`/${t.id}`))?.id ?? "vitals";

  return (
    <div className="min-h-screen bg-gray-50">
      <OfflineIndicator isOnline={isOnline} />

      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between py-4">
            <button
              type="button"
              onClick={() => router.push("/doku")}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              Übersicht
            </button>
            <h1 className="text-base font-semibold text-gray-900">Pflegedokumentation</h1>
            <div className="w-20" />
          </div>

          <nav
            className="flex overflow-x-auto -mx-4 px-4 gap-1 pb-0"
            aria-label="Dokumentations-Navigation"
          >
            {TABS.map((tab) => (
              <Link
                key={tab.id}
                href={tab.href(patientId)}
                className={[
                  "flex-shrink-0 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                  activeTab === tab.id
                    ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
                    : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300",
                ].join(" ")}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <RiskBanner patientId={patientId} />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {TABS.map((tab) => (
            <Link
              key={tab.id}
              href={tab.href(patientId)}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-400 hover:shadow-md transition-all active:scale-95"
            >
              <div className="mb-2">
                {tab.id === "vitals" && <BarChart2 className="w-8 h-8" />}
                {tab.id === "sis" && <ClipboardList className="w-8 h-8" />}
                {tab.id === "care-plan" && <FileEdit className="w-8 h-8" />}
                {tab.id === "expert" && <FlaskConical className="w-8 h-8" />}
                {tab.id === "wounds" && <Bandage className="w-8 h-8" />}
                {tab.id === "visit-notes" && <FileText className="w-8 h-8" />}
                {tab.id === "medication" && <Pill className="w-8 h-8" />}
              </div>
              <h3 className="font-semibold text-gray-900">{tab.label}</h3>
              <p className="text-xs text-gray-500 mt-1">
                {tab.id === "vitals" && "Messwerte erfassen & Verlauf"}
                {tab.id === "sis" && "6 Themenfelder Risikobewertung"}
                {tab.id === "care-plan" && "Maßnahmenplan & Signatur"}
                {tab.id === "expert" && "Braden, MNA, NRS, Sturz..."}
                {tab.id === "wounds" && "Wundkarte & Verbandwechsel"}
                {tab.id === "visit-notes" && "Schnelldokumentation"}
                {tab.id === "medication" && "Medikamentengabe dokumentieren"}
              </p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
