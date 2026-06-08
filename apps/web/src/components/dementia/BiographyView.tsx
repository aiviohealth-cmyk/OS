"use client";

import { useState, useEffect } from "react";
import { getBiography } from "@/lib/api/dementia";
import type { Biography as BiographyType } from "@/types/dementia";
import { EmptyState } from "@/components/ui/EmptyState";
import { User } from "lucide-react";

interface BiographyViewProps {
  clientId: string;
  onEdit?: () => void;
}

export function BiographyView({ clientId, onEdit }: BiographyViewProps) {
  const [biography, setBiography] = useState<BiographyType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadBiography() {
      try {
        const result = await getBiography(clientId);
        setBiography(result);
      } catch (error) {
        console.error("Error loading biography:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadBiography();
  }, [clientId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[var(--brand-ink)]" />
      </div>
    );
  }

  if (!biography || !biography.content) {
    return (
      <EmptyState
        emptyStateType="first-use"
        icon={User}
        title="Biografie"
        description="Noch keine Biografie vorhanden. Erfasse die Biografie für eine personenzentrierte Pflege."
        action={{ label: "Biografie erstellen +", onClick: () => onEdit?.() }}
      />
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-1 text-xs font-medium text-[var(--brand-ink)] hover:text-[var(--brand-slate)]"
        >
          Bearbeiten
        </button>
      </div>
      <div className="prose prose-sm max-w-none">
        <p className="whitespace-pre-wrap text-gray-900">{biography.content}</p>
      </div>
    </div>
  );
}
