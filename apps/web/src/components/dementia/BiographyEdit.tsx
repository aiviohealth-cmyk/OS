"use client";

import { useState, useEffect } from "react";
import { saveBiography, getBiography } from "@/lib/api/dementia";
import { useToast } from "@/components/ui/Toaster";

interface BiographyEditProps {
  clientId: string;
  initialContent?: string;
  onSave?: () => void;
  onCancel?: () => void;
}

export function BiographyEdit({
  clientId,
  initialContent = "",
  onSave,
  onCancel,
}: BiographyEditProps) {
  const [content, setContent] = useState(initialContent);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    const loadBiography = async () => {
      try {
        const existing = await getBiography(clientId);
        if (existing?.content) {
          setContent(existing.content);
        }
      } catch (error) {
        console.error("Error loading biography:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadBiography();
  }, [clientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await saveBiography(clientId, content);
      toast.success("Biografie gespeichert");
      onSave?.();
    } catch (error) {
      console.error("Error saving biography:", error);
      toast.error("Beim Speichern ist ein Fehler aufgetreten.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--brand-ink)]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-4">
      <div className="space-y-2">
        <label htmlFor="biography-content" className="text-sm font-semibold text-gray-700 block">
          Biografische Informationen
        </label>
        <textarea
          id="biography-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={8}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--color-info)] focus:border-[var(--brand-ink)]"
          placeholder="Lebensgeschichte, wichtige Ereignisse, Präferenzen, Hobbys, Familie..."
          required
        />
        <p className="text-xs text-gray-500">
          Erfassen Sie hier die Lebensgeschichte und wichtige biografische Details des Klienten.
        </p>
      </div>

      <div className="flex gap-2 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 md:flex-none px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200 transition-colors"
          >
            Abbrechen
          </button>
        )}
        <button
          type="submit"
          disabled={isSaving}
          className="flex-1 md:flex-none px-4 py-2 bg-[var(--brand-ink)] text-white text-sm font-semibold rounded-lg hover:bg-[var(--brand-slate)] disabled:opacity-50 transition-colors"
        >
          {isSaving ? "Speichern..." : "Speichern"}
        </button>
      </div>
    </form>
  );
}
