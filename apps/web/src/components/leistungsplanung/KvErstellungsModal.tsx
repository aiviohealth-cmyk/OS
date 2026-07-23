"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { X, Mail, Copy, Check } from "lucide-react";
import { useState } from "react";

interface KvErstellungsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    recipientName?: string;
    recipientEmail?: string;
    recipientType: "patient" | "kontakt" | "other";
  }) => Promise<void>;
  response?: { token: string; signUrl: string; expiresAt: string } | null;
  isSubmitting: boolean;
  error: string | null;
}

export function KvErstellungsModal({
  isOpen,
  onClose,
  onSubmit,
  response,
  isSubmitting,
  error,
}: KvErstellungsModalProps) {
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientType, setRecipientType] = useState<"patient" | "kontakt" | "other">("patient");
  const [copied, setCopied] = useState(false);

  const fullSignUrl = response?.signUrl
    ? `${typeof window !== "undefined" ? window.location.origin : ""}${response.signUrl}`
    : "";

  const handleCopy = async () => {
    if (fullSignUrl) {
      await navigator.clipboard.writeText(fullSignUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmit = async () => {
    await onSubmit({
      recipientName: recipientName || undefined,
      recipientEmail: recipientEmail || undefined,
      recipientType,
    });
  };

  const handleClose = () => {
    setRecipientName("");
    setRecipientEmail("");
    setRecipientType("patient");
    setCopied(false);
    onClose();
  };

  if (!isOpen) return null;

  if (response) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <BackdropOverlay onClick={handleClose} />
        <div className="relative z-10 bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">KV erstellt</h3>
            <button
              type="button"
              onClick={handleClose}
              className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-sm font-medium text-green-800 mb-1">
                Der Kostenvoranschlag wurde erfolgreich erstellt.
              </p>
              <p className="text-xs text-green-600">
                Gültig bis: {new Date(response.expiresAt).toLocaleDateString("de-DE")}
              </p>
            </div>

            <div>
              <label
                htmlFor="sign-url-input"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Signierlink
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="sign-url-input"
                  type="text"
                  readOnly
                  value={fullSignUrl}
                  className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-700"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
                  title="Link kopieren"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-500" />
                  )}
                </button>
              </div>
              {copied && (
                <p className="mt-1 text-xs text-green-600">Link in Zwischenablage kopiert</p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors font-medium text-sm"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <BackdropOverlay onClick={handleClose} />
      <div className="relative z-10 bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">KV erstellen</h3>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <p className="block text-sm font-medium text-gray-700 mb-1">Empfänger-Typ</p>
            <div className="flex gap-2">
              {(["patient", "kontakt", "other"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setRecipientType(type)}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    recipientType === type
                      ? "bg-purple-50 border-purple-300 text-purple-700"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {type === "patient" ? "Patient" : type === "kontakt" ? "Kontakt" : "Sonstige"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="kv-recipient-name"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Name des Empfängers
            </label>
            <input
              id="kv-recipient-name"
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="z.B. Max Mustermann"
            />
          </div>

          <div>
            <label
              htmlFor="kv-recipient-email"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              E-Mail (optional)
            </label>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-gray-400" />
              <input
                id="kv-recipient-email"
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="max@beispiel.de"
              />
            </div>
            <p className="mt-1 text-xs text-gray-400">
              Wenn angegeben, wird der Signierlink per E-Mail versendet.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm disabled:cursor-not-allowed"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-lg transition-colors font-medium text-sm disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Erstelle..." : "KV erstellen"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
