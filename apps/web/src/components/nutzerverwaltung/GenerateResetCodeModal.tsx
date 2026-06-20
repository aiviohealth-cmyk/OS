"use client";

import { Button } from "@/components/atoms/Button";
import { Modal } from "@/components/molecules/Modal";
import { generateResetCode } from "@/lib/api/auth";
import { useState } from "react";

interface GenerateResetCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
}

export function GenerateResetCodeModal({
  isOpen,
  onClose,
  userId,
  userName,
}: GenerateResetCodeModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCloseWarning, setShowCloseWarning] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await generateResetCode(userId);
      setGeneratedCode(result.code);
      setExpiresAt(new Date(result.expiresAt).toLocaleString("de-DE"));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "GENERATE_FAILED";
      if (msg === "FORBIDDEN") {
        setError("Keine Berechtigung. Nur Admins können Einmal-Codes generieren.");
      } else if (msg === "CONNECTION_ERROR") {
        setError("Verbindungsfehler. Bitte erneut versuchen.");
      } else {
        setError("Code konnte nicht generiert werden. Bitte erneut versuchen.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (generatedCode) {
      try {
        await navigator.clipboard.writeText(generatedCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Fallback für ältere Browser
        const textArea = document.createElement("textarea");
        textArea.value = generatedCode;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  const handleClose = () => {
    setGeneratedCode(null);
    setExpiresAt(null);
    setError(null);
    setCopied(false);
    setShowCloseWarning(false);
    onClose();
  };

  const handleCloseWithWarning = () => {
    if (generatedCode && !copied) {
      setShowCloseWarning(true);
    } else {
      handleClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Einmal-Code generieren"
      size="md"
      closeOnBackdrop={false}
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Für Nutzer:{" "}
          <span className="font-medium text-gray-900 dark:text-gray-50">{userName}</span>
        </p>

        {!generatedCode ? (
          <>
            <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                Ein Einmal-Code wird generiert. Der Code ist 30 Minuten gültig und kann nur einmal
                verwendet werden. Gib den Code dem Nutzer sicher (z.B. via WhatsApp oder Telefon).
              </p>
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={handleClose}>
                Abbrechen
              </Button>
              <Button type="button" variant="primary" isLoading={loading} onClick={handleGenerate}>
                Code generieren
              </Button>
            </div>
          </>
        ) : showCloseWarning ? (
          <>
            <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-2">
                Code wurde noch nicht kopiert!
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Möchten Sie den Modal wirklich schließen, ohne den Code kopiert zu haben?
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowCloseWarning(false)}>
                Zurück
              </Button>
              <Button type="button" variant="primary" onClick={handleClose}>
                Trotzdem schließen
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-sm font-medium text-green-800 dark:text-green-200">
                  Einmal-Code:
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-xs px-2 py-1 rounded bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-800 transition-colors"
                  aria-label="Code kopieren"
                >
                  {copied ? "✓ Kopiert" : "Kopieren"}
                </button>
              </div>
              <p className="text-3xl font-mono font-bold text-green-900 dark:text-green-100 tracking-wider mb-2">
                {generatedCode}
              </p>
              <p className="text-xs text-green-700 dark:text-green-300">Gültig bis: {expiresAt}</p>
            </div>

            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
              <p className="text-sm text-blue-800 dark:text-blue-200">
                Anleitung: Der Nutzer gibt diesen Code auf{" "}
                <code className="text-xs">/reset-password</code> im Tab &quot;Einmal-Code&quot; ein
                und kann dann sein Passwort zurücksetzen.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={handleCloseWithWarning}>
                Schließen
              </Button>
              <Button type="button" variant="primary" onClick={handleClose}>
                Fertig
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
