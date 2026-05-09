import type React from "react";
import { useState } from "react";
import { Modal } from "../molecules/Modal";
import { Button } from "../atoms/Button";

export type SyncErrorType =
  | "network"
  | "conflict"
  | "validation"
  | "server"
  | "unknown";

interface SyncErrorModalProps {
  isOpen: boolean;
  errorType: SyncErrorType;
  errorMessage?: string;
  itemCount?: number;
  onRetry: () => void;
  onCancel: () => void;
  isRetrying?: boolean;
}

export const SyncErrorModal: React.FC<SyncErrorModalProps> = ({
  isOpen,
  errorType,
  errorMessage,
  itemCount = 1,
  onRetry,
  onCancel,
  isRetrying = false,
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const errorDetails: Record<
    SyncErrorType,
    { title: string; description: string; icon: string }
  > = {
    network: {
      title: "Netzwerkfehler",
      description:
        "Die Verbindung zur Servern wurde unterbrochen. Überprüfen Sie Ihre Internetverbindung und versuchen Sie es später erneut.",
      icon: "📡",
    },
    conflict: {
      title: "Datenkollision",
      description: `${itemCount} Einträge konnten nicht synchronisiert werden, da sie auf dem Server geändert wurden. Die lokalen Änderungen werden überschrieben.`,
      icon: "⚠️",
    },
    validation: {
      title: "Validierungsfehler",
      description: `${itemCount} Einträge erfüllen nicht die erforderlichen Kriterien. Überprüfen Sie die Daten und versuchen Sie es erneut.`,
      icon: "❌",
    },
    server: {
      title: "Serverfehler",
      description:
        "Der Server hat einen Fehler gemeldet. Bitte versuchen Sie es später erneut. Wenn das Problem weiterhin besteht, kontaktieren Sie den Support.",
      icon: "🖥️",
    },
    unknown: {
      title: "Synchronisierungsfehler",
      description:
        "Ein unbekannter Fehler ist aufgetreten. Bitte versuchen Sie es erneut.",
      icon: "❓",
    },
  };

  const { title, description, icon } = errorDetails[errorType];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={`${icon} ${title}`}
      closeOnBackdrop={false}
      footer={
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="md"
            onClick={onCancel}
            disabled={isRetrying}
            fullWidth
          >
            Abbrechen
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={onRetry}
            isLoading={isRetrying}
            fullWidth
          >
            Erneut versuchen
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-body text-slate-700 dark:text-slate-300">
          {description}
        </p>

        {errorMessage && (
          <>
            <button
              type="button"
              onClick={() => setShowDetails(!showDetails)}
              className="text-caption text-primary-600 dark:text-primary-400 hover:underline transition-colors"
            >
              {showDetails ? "▼ Details ausblenden" : "▶ Details anzeigen"}
            </button>

            {showDetails && (
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700">
                <p className="text-caption text-slate-600 dark:text-slate-400 font-mono">
                  {errorMessage}
                </p>
              </div>
            )}
          </>
        )}

        {/* Retry Info */}
        <div className="p-3 bg-primary-50 dark:bg-primary-950 rounded border border-primary-200 dark:border-primary-800">
          <p className="text-caption text-primary-900 dark:text-primary-100">
            💡 Tipp: Die Daten werden automatisch erneut synchronisiert, wenn
            die Verbindung wiederhergestellt ist.
          </p>
        </div>
      </div>
    </Modal>
  );
};

SyncErrorModal.displayName = "SyncErrorModal";
