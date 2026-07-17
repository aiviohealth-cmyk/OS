"use client";

import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/ui/Spinner";
import { EditStaffModal } from "@/components/mitarbeitende/EditStaffModal";
import { CatalogQualificationsTab } from "@/components/mitarbeitende/CatalogQualificationsTab";
import { StaffDocumentsTab } from "@/components/mitarbeitende/StaffDocumentsTab";
import { type StaffMember, getStaffMember } from "@/lib/api/staff";
import { ArrowLeft, Pencil } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Tab = "qualifikationen" | "dokumente";

const TABS: { id: Tab; label: string }[] = [
  { id: "qualifikationen", label: "Qualifikationen" },
  { id: "dokumente", label: "Dokumente" },
];

export default function StaffDetailPage() {
  const params = useParams();
  const router = useRouter();
  const staffId = params.id as string;

  const [activeTab, setActiveTab] = useState<Tab>("qualifikationen");
  const [staff, setStaff] = useState<StaffMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await getStaffMember(staffId);
        setStaff(data);
      } catch {
        setError("Mitarbeiter:in konnte nicht geladen werden.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [staffId]);

  function handleEditSaved() {
    getStaffMember(staffId)
      .then(setStaff)
      .catch(() => {});
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-700 dark:text-red-400">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => router.back()} aria-label="Zurück">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="text-h2 font-bold">
              {staff?.firstName} {staff?.lastName}
            </h1>
          </div>
          <Button variant="primary" size="sm" onClick={() => setEditModalOpen(true)}>
            <Pencil className="w-4 h-4 mr-1" />
            Bearbeiten
          </Button>
        </div>

        <div className="flex border-b border-gray-200 dark:border-gray-700 -mx-4 px-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px ${
                activeTab === tab.id
                  ? "border-[var(--brand-ink)] text-[var(--brand-ink)] dark:text-gray-400 dark:border-gray-400"
                  : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-6">
        {activeTab === "qualifikationen" && <CatalogQualificationsTab staffId={staffId} />}
        {activeTab === "dokumente" && <StaffDocumentsTab staffId={staffId} />}
      </div>

      {editModalOpen && (
        <EditStaffModal
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            handleEditSaved();
          }}
          staffId={staffId}
        />
      )}
    </div>
  );
}
