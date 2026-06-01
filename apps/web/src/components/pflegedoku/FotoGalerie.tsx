"use client";

import { useEffect, useState } from "react";

interface SkinPhoto {
  id: string;
  client_id: string;
  url: string;
  thumbnail_url?: string;
  caption?: string;
  consent_given: boolean;
  uploaded_by?: string;
  uploaded_at: string;
}

interface FotoGalerieProps {
  patientId: string;
}

export function FotoGalerie({ patientId }: FotoGalerieProps) {
  const [photos, setPhotos] = useState<SkinPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<SkinPhoto | null>(null);

  useEffect(() => {
    const fetchPhotos = async () => {
      try {
        const response = await fetch(`/api/v1/clients/${patientId}/skin-photos`);
        if (response.ok) {
          const data = await response.json();
          setPhotos(data);
        }
      } catch (error) {
        console.error("Failed to fetch photos:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPhotos();
  }, [patientId]);

  if (loading) {
    return <div className="text-sm text-gray-500">Lade Fotos...</div>;
  }

  if (photos.length === 0) {
    return <p className="text-sm text-gray-500">Keine Fotos vorhanden</p>;
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {photos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setSelectedPhoto(photo)}
            className="group relative aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-[var(--brand-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-info)]"
          >
            <img
              src={photo.thumbnail_url || photo.url}
              alt={photo.caption || "Hautfoto"}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity" />
            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent">
              <p className="text-xs text-white truncate">{photo.caption || "Ohne Beschriftung"}</p>
              <p className="text-xs text-gray-300">
                {new Date(photo.uploaded_at).toLocaleDateString("de-DE")}
              </p>
            </div>
          </button>
        ))}
      </div>

      {selectedPhoto && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div
              className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
              onClick={() => setSelectedPhoto(null)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSelectedPhoto(null);
              }}
              role="button"
              tabIndex={0}
              aria-label="Modal schließen"
            />

            <div className="inline-block w-full max-w-4xl my-8 overflow-hidden text-left align-middle transition-all transform bg-white rounded-lg">
              <div className="relative">
                <img
                  src={selectedPhoto.url}
                  alt={selectedPhoto.caption || "Hautfoto"}
                  className="w-full h-auto"
                />
                <button
                  type="button"
                  onClick={() => setSelectedPhoto(null)}
                  className="absolute top-4 right-4 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100"
                >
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
              <div className="p-4">
                {selectedPhoto.caption && (
                  <p className="text-sm font-medium text-gray-900">{selectedPhoto.caption}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Hochgeladen am {new Date(selectedPhoto.uploaded_at).toLocaleString("de-DE")}
                  {selectedPhoto.uploaded_by && ` von ${selectedPhoto.uploaded_by}`}
                </p>
                {selectedPhoto.consent_given && (
                  <p className="text-xs text-green-600 mt-1">✓ Einwilligung liegt vor</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
