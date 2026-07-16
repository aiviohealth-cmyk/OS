"use client";

import { SignatureCapture } from "@/components/kv/SignatureCapture";
import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { Button } from "@/components/atoms/Button";
import { useToast } from "@/components/ui/Toaster";
import { CheckCircle, FileText, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import styles from "./sign-page.module.css";

const API_BASE = "/api/v1";

type SignStatus = "loading" | "loaded" | "signed" | "error" | "expired" | "confirming";

interface SignData {
  leistungsplanung: {
    id: string;
    name?: string;
    status?: string;
    signatureStatus?: string;
    signatureRecipient?: { name?: string; email?: string; type?: string } | null;
    kvStatus?: string;
  };
  blocks: Array<{
    id: string;
    name?: string;
    description?: string;
    reihenfolge?: number;
    leistungen?: Array<{
      id: string;
      name?: string;
      lkNumber?: string;
      description?: string;
      haeufigkeit?: string;
      menge?: number;
      preisCents?: number;
    }>;
  }>;
}

export default function SignPageClient({ token }: { token: string }) {
  const toast = useToast();
  const [status, setStatus] = useState<SignStatus>("loading");
  const [data, setData] = useState<SignData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSignData = useCallback(async () => {
    try {
      setStatus("loading");
      setErrorMessage(null);
      const res = await fetch(`${API_BASE}/sign/${token}`);
      if (!res.ok) {
        if (res.status === 410) {
          setStatus("expired");
          setErrorMessage("Der Unterschrifts-Link ist abgelaufen oder wurde bereits verwendet.");
          return;
        }
        if (res.status === 401) {
          setStatus("error");
          setErrorMessage("Ungültiger oder abgelaufener Link.");
          return;
        }
        throw new Error(`Unerwarteter Fehler (${res.status})`);
      }
      const json: SignData = await res.json();
      if (json.leistungsplanung?.signatureStatus === "signed") {
        setStatus("signed");
        setData(json);
        return;
      }
      setData(json);
      setStatus("loaded");
    } catch {
      setStatus("error");
      setErrorMessage("Die Seite konnte nicht geladen werden. Bitte versuchen Sie es erneut.");
    }
  }, [token]);

  useEffect(() => {
    loadSignData();
  }, [loadSignData]);

  const handleConfirm = useCallback(
    async (base64Png: string) => {
      try {
        setStatus("confirming");
        const res = await fetch(`${API_BASE}/sign/${token}/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            signaturePng: base64Png,
            signerName: data?.leistungsplanung?.signatureRecipient?.name ?? undefined,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err?.error || "Signatur konnte nicht bestätigt werden");
        }
        setStatus("signed");
        toast.success("Unterschrift erfolgreich bestätigt.");
      } catch (err: unknown) {
        setStatus("loaded");
        toast.error(err instanceof Error ? err.message : "Signatur konnte nicht bestätigt werden.");
      }
    },
    [token, data, toast]
  );

  if (status === "loading") {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <Loader2 className={styles.spinner} />
          <p className={styles.loadingText}>Unterschriftsseite wird geladen…</p>
        </div>
      </div>
    );
  }

  if (status === "error" || status === "expired") {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <div className={styles.statusIcon}>
            {status === "expired" ? (
              <XCircle className={styles.iconError} />
            ) : (
              <XCircle className={styles.iconError} />
            )}
          </div>
          <h1 className={styles.title}>{status === "expired" ? "Link abgelaufen" : "Fehler"}</h1>
          <p className={styles.message}>{errorMessage}</p>
          <p className={styles.subMessage}>
            Bitte wenden Sie sich an Ihren Pflegedienst, um einen neuen Link zu erhalten.
          </p>
        </div>
      </div>
    );
  }

  if (status === "signed") {
    return (
      <div className={styles.root}>
        <div className={styles.card}>
          <div className={styles.statusIcon}>
            <CheckCircle className={styles.iconSuccess} />
          </div>
          <h1 className={styles.title}>Unterschrift bestätigt</h1>
          <p className={styles.message}>
            Vielen Dank! Ihre Unterschrift wurde erfolgreich erfasst.
          </p>
          {data?.leistungsplanung?.name && (
            <div className={styles.docInfo}>
              <FileText className={styles.docIcon} />
              <span>{data.leistungsplanung.name}</span>
            </div>
          )}
          <p className={styles.subMessage}>Sie können diese Seite jetzt schließen.</p>
        </div>
      </div>
    );
  }

  const recipientName =
    data?.leistungsplanung?.signatureRecipient?.name ?? "Patient/in bzw. Betreuer/in";
  const docName = data?.leistungsplanung?.name ?? "Leistungsplanung";
  const blocks = data?.blocks ?? [];

  return (
    <div className={styles.root}>
      <div className={styles.scrollContainer}>
        <div className={styles.header}>
          <div className={styles.brandRow}>
            <AtmenderRing size="md" />
            <span className={styles.brandName}>Orai care</span>
          </div>
          <ShieldCheck className={styles.shieldIcon} />
          <span className={styles.secureLabel}>Sichere Unterschrift</span>
        </div>

        <div className={styles.content}>
          <h1 className={styles.title}>Unterschrift leisten</h1>
          <p className={styles.subtitle}>
            Bitte prüfen Sie die folgenden Angaben und leisten Sie Ihre Unterschrift.
          </p>

          <div className={styles.docCard}>
            <div className={styles.docHeader}>
              <FileText className={styles.docIcon} />
              <div>
                <p className={styles.docTitle}>{docName}</p>
                {data?.leistungsplanung?.kvStatus && (
                  <p className={styles.docStatus}>{data.leistungsplanung.kvStatus}</p>
                )}
              </div>
            </div>

            {blocks.length > 0 && (
              <div className={styles.blocks}>
                {blocks.map((block) => (
                  <div key={block.id} className={styles.block}>
                    <p className={styles.blockName}>{block.name || `Block ${block.id}`}</p>
                    {block.leistungen && block.leistungen.length > 0 && (
                      <ul className={styles.leistungList}>
                        {block.leistungen.map((l) => (
                          <li key={l.id} className={styles.leistungItem}>
                            <span className={styles.lkNumber}>{l.lkNumber ?? l.id}</span>
                            <span className={styles.lkName}>{l.name || l.description}</span>
                            {l.haeufigkeit && (
                              <span className={styles.lkFreq}>{l.haeufigkeit}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.signatureSection}>
            <SignatureCapture
              signerName={recipientName}
              onConfirm={handleConfirm}
              onCancel={() => loadSignData()}
            />
          </div>

          {status === "confirming" && (
            <div className={styles.confirmingOverlay}>
              <Loader2 className={styles.spinner} />
              <span>Unterschrift wird gespeichert…</span>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <p>© {new Date().getFullYear()} Orai GmbH · Berlin</p>
        </div>
      </div>
    </div>
  );
}
