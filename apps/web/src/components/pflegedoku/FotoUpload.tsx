"use client";

import { useToast } from "@/components/ui/Toaster";
import { useState } from "react";

interface FotoUploadProps {
  patientId: string;
  onComplete: () => void;
  onClose: () => void;
}

interface UploadedPhoto {
  id: string;
  url: string;
  caption?: string;
  consent_given: boolean;
  uploaded_at: string;
}

export function FotoUpload({ patientId, onComplete, onClose }: FotoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [caption, setCaption] = useState("");
  const toast = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!consent) {
      toast.error("Bitte bestätigen Sie die Einwilligung des Klienten");
      return;
    }

    setUploading(true);
    try {
      const response = await fetch(`/api/v1/clients/${patientId}/skin-photos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption,
          consent_given: consent,
        }),
      });

      if (response.ok) {
        toast.success("Foto wurde hochgeladen");
        onComplete();
      } else {
        throw new Error("Upload failed");
      }
    } catch (error) {
      toast.error("Upload nicht möglich");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
          }}
          role="button"
          tabIndex={0}
          aria-label="Modal schließen"
        />

        <div className="inline-block w-full max-w-lg p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg">
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Foto hochladen</h2>
              <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-500">
                <span className="sr-only">Schließen</span>
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <title>Schließen</title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {!preview ? (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  stroke="currentColor"
                  fill="none"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <path
                    d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="mt-2">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer bg-white rounded-md font-medium text-[var(--brand-ink)] hover:text-[var(--brand-ink)]"
                  >
                    <span>Datei auswählen</span>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      className="sr-only"
                      accept="image/*"
                      onChange={handleFileSelect}
                    />
                  </label>
                </div>
                <p className="text-xs text-gray-500 mt-1">PNG, JPG bis zu 5MB</p>
              </div>
            ) : (
              <div>
                <img
                  src={preview}
                  alt="Vorschau"
                  className="w-full h-auto rounded-lg border border-gray-200"
                />
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="mt-2 text-sm text-[var(--brand-ink)] hover:text-[var(--brand-ink)]"
                >
                  Anderes Foto auswählen
                </button>
              </div>
            )}

            <div>
              <label htmlFor="caption" className="block text-sm font-medium text-gray-700">
                Bildunterschrift (optional)
              </label>
              <input
                type="text"
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--color-info)] sm:text-sm"
                placeholder="z.B. Dekubitus Sakralbereich"
              />
            </div>

            <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200">
              <label className="flex items-start space-x-2">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 rounded border-gray-300 text-[var(--brand-ink)] focus:ring-[var(--color-info)]"
                />
                <span className="text-sm text-yellow-800">
                  <strong>Einwilligung erforderlich:</strong> Ich bestätige, dass der Klient/die
                  gesetzliche Betreuungsperson der Fotoaufnahme zur Dokumentationszwecken zugestimmt
                  hat.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleUpload}
                disabled={uploading || !preview}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50"
              >
                {uploading ? "Hochladen..." : "Hochladen"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
