"use client";

import type React from "react";
import { useState, useRef, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { listAnnexes, signAnnex } from "@/lib/api/kv";
import type { AnnexType, ContractAnnex } from "@/lib/api/kv";

interface AnnexMeta {
  type: AnnexType;
  label: string;
  feature: string;
  summary: string;
}

const ANNEXES: AnnexMeta[] = [
  {
    type: "a",
    label: "Anhang A",
    feature: "Sprachaufzeichnung",
    summary:
      "Einwilligung zur Aufzeichnung und KI-gestützten Verarbeitung von Sprache im Rahmen der Pflegedokumentation. Die Aufnahmen werden ausschließlich zur Erstellung der Pflegedokumentation verwendet und nach Verarbeitung gelöscht. Eine Weitergabe an Dritte erfolgt nicht.",
  },
  {
    type: "b",
    label: "Anhang B",
    feature: "Fotoaufnahmen",
    summary:
      "Einwilligung zur Aufnahme und Speicherung von Fotos (z. B. Wundfotos) zur Pflegedokumentation. Fotos werden ausschließlich für medizinisch-pflegerische Zwecke verwendet, in der Patientenakte gespeichert und nicht ohne gesonderte Einwilligung weitergegeben.",
  },
  {
    type: "c",
    label: "Anhang C",
    feature: "KI-Verarbeitung",
    summary:
      "Einwilligung zur Verarbeitung von Pflege- und Gesundheitsdaten durch KI-Systeme zur automatischen Erstellung von Pflegeberichten, Tourplanung und Abrechnungsvorbereitung. Die KI-Verarbeitung erfolgt innerhalb der EU gemäß DSGVO. Ergebnisse werden stets durch Pflegepersonal geprüft.",
  },
  {
    type: "d",
    label: "Anhang D",
    feature: "Datenschutz-Grundeinwilligung",
    summary:
      "Allgemeine Einwilligung zur Verarbeitung personenbezogener Daten im Rahmen des Pflegevertrags gemäß Art. 6 Abs. 1 lit. a DSGVO. Umfasst Stammdaten, Kontaktdaten, Abrechnungsdaten sowie pflegerelevante Gesundheitsdaten. Rechte auf Auskunft, Berichtigung und Löschung bleiben unberührt.",
  },
];

function getDeviceInfo(): string {
  if (typeof navigator === "undefined") return "Unbekanntes Gerät";
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Win/.test(ua)) return "Windows";
  if (/Mac/.test(ua)) return "Mac";
  return "Browser";
}

interface SignaturePadProps {
  onConfirm: (dataUrl: string) => void;
  onCancel: () => void;
}

const SignaturePad: React.FC<SignaturePadProps> = ({ onConfirm, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const [isEmpty, setIsEmpty] = useState(true);

  const getPoint = (
    e: React.MouseEvent | React.TouchEvent,
    canvas: HTMLCanvasElement,
  ): { x: number; y: number } => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      const touch = e.touches[0];
      if (!touch) return { x: 0, y: 0 };
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: uses only refs and event coords
  const startDrawing = useCallback(
    (
      e:
        | React.MouseEvent<HTMLCanvasElement>
        | React.TouchEvent<HTMLCanvasElement>,
    ) => {
      e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      isDrawingRef.current = true;
      setIsEmpty(false);
      const { x, y } = getPoint(e, canvas);
      ctx.beginPath();
      ctx.moveTo(x, y);
    },
    [],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: uses only refs and event coords
  const draw = useCallback(
    (
      e:
        | React.MouseEvent<HTMLCanvasElement>
        | React.TouchEvent<HTMLCanvasElement>,
    ) => {
      e.preventDefault();
      if (!isDrawingRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const { x, y } = getPoint(e, canvas);
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#1e293b";
      ctx.lineTo(x, y);
      ctx.stroke();
    },
    [],
  );

  const stopDrawing = useCallback(() => {
    isDrawingRef.current = false;
  }, []);

  const handleClear = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(16, canvas.height * 0.7);
    ctx.lineTo(canvas.width - 16, canvas.height * 0.7);
    ctx.stroke();
    ctx.setLineDash([]);
  }, []);

  return (
    <div className="space-y-3">
      <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg overflow-hidden bg-white dark:bg-slate-900 touch-none">
        <canvas
          ref={canvasRef}
          width={560}
          height={160}
          className="w-full cursor-crosshair"
          style={{ touchAction: "none" }}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          aria-label="Unterschriftsfeld"
          role="img"
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleClear}
          disabled={isEmpty}
          type="button"
        >
          Löschen
        </Button>
        <Button variant="secondary" size="sm" onClick={onCancel} type="button">
          Abbrechen
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={isEmpty}
          type="button"
          onClick={() => {
            const canvas = canvasRef.current;
            if (!canvas || isEmpty) return;
            onConfirm(canvas.toDataURL("image/png"));
          }}
        >
          Unterschrift übernehmen
        </Button>
      </div>
    </div>
  );
};

SignaturePad.displayName = "SignaturePad";

interface VertragAnnexSectionProps {
  contractId: string;
  onAllSigned?: () => void;
  onSigned?: () => void;
}

export const VertragAnnexSection: React.FC<VertragAnnexSectionProps> = ({
  contractId,
  onAllSigned,
  onSigned,
}) => {
  const [annexes, setAnnexes] = useState<ContractAnnex[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<AnnexType, boolean>>({
    a: false,
    b: false,
    c: false,
    d: false,
  });
  const [acknowledged, setAcknowledged] = useState<Record<AnnexType, boolean>>({
    a: false,
    b: false,
    c: false,
    d: false,
  });
  const [signerName, setSignerName] = useState("");
  const [useTypedSignature, setUseTypedSignature] = useState(false);
  const [drawnSignature, setDrawnSignature] = useState<string | null>(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successAnnexes, setSuccessAnnexes] = useState<AnnexType[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await listAnnexes(contractId);
      setAnnexes(data);
      // Pre-mark already-signed annexes
      const signed: AnnexType[] = data
        .filter((a) => a.status === "signed")
        .map((a) => a.annexType);
      setSuccessAnnexes(signed);
    } catch {
      setLoadError(null); // gracefully degrade — annexes may not exist yet
    }
  }, [contractId]);

  useEffect(() => {
    load();
  }, [load]);

  const pendingAnnexes = ANNEXES.filter(
    (a) =>
      !successAnnexes.includes(a.type) &&
      !annexes.find((x) => x.annexType === a.type && x.status === "signed"),
  );

  const allSignedNow =
    ANNEXES.every((a) => successAnnexes.includes(a.type)) ||
    pendingAnnexes.length === 0;

  useEffect(() => {
    if (allSignedNow) onAllSigned?.();
  }, [allSignedNow, onAllSigned]);

  const allAcknowledged = pendingAnnexes.every((a) => acknowledged[a.type]);

  const toggleExpand = (type: AnnexType) => {
    setExpanded((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  const handleAcknowledge = (type: AnnexType, checked: boolean) => {
    setAcknowledged((prev) => ({ ...prev, [type]: checked }));
  };

  const handleSubmit = async () => {
    if (!signerName.trim()) return;
    if (!useTypedSignature && !drawnSignature) return;

    setSubmitting(true);
    setSubmitError(null);

    const signatureData = useTypedSignature
      ? undefined
      : (drawnSignature ?? undefined);
    const deviceInfo = getDeviceInfo();
    const typesToSign = pendingAnnexes
      .filter((a) => acknowledged[a.type])
      .map((a) => a.type);

    const results: AnnexType[] = [];
    for (const annexType of typesToSign) {
      try {
        await signAnnex(contractId, annexType, {
          signerName: signerName.trim(),
          signatureData,
          deviceInfo,
        });
        results.push(annexType);
      } catch {
        // continue with others
      }
    }

    setSuccessAnnexes((prev) => [...prev, ...results]);
    if (results.length < typesToSign.length) {
      setSubmitError("Einige Anhänge konnten nicht unterschrieben werden.");
    }
    setSubmitting(false);
    if (results.length > 0) {
      setSignerName("");
      setDrawnSignature(null);
      setShowSignaturePad(false);
      setAcknowledged({ a: false, b: false, c: false, d: false });
      onSigned?.();
    }
  };

  if (loadError) return null;

  const signedAnnexTypes = [
    ...successAnnexes,
    ...annexes.filter((a) => a.status === "signed").map((a) => a.annexType),
  ].filter((v, i, arr) => arr.indexOf(v) === i);

  if (signedAnnexTypes.length === 4) {
    return (
      <Card>
        <CardHeader>
          <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
            DSGVO-Einwilligungen
          </h2>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-sm text-success-700 dark:text-success-400 font-medium">
            <span>✓</span>
            <span>Alle 4 Anhänge unterzeichnet</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
            DSGVO-Einwilligungen
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {signedAnnexTypes.length}/4 unterzeichnet
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Bitte lesen Sie die folgenden Anhänge und bestätigen Sie die
          Kenntnisnahme.
        </p>

        {ANNEXES.map((annex) => {
          const isSigned = signedAnnexTypes.includes(annex.type);
          const isExpanded = expanded[annex.type];
          const isAcknowledged = acknowledged[annex.type];

          return (
            <div
              key={annex.type}
              className={`border rounded-md overflow-hidden ${
                isSigned
                  ? "border-success-200 dark:border-success-800 bg-success-50 dark:bg-success-900/10"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <button
                type="button"
                onClick={() => !isSigned && toggleExpand(annex.type)}
                className="w-full flex items-center justify-between px-4 py-3 text-left min-h-[44px]"
              >
                <div className="flex items-center gap-3">
                  {isSigned ? (
                    <span className="text-success-600 dark:text-success-400 text-sm font-bold">
                      ✓
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-slate-400 dark:text-slate-500">
                      {annex.type.toUpperCase()}
                    </span>
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {annex.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {annex.feature}
                    </p>
                  </div>
                </div>
                {!isSigned && (
                  <span className="text-slate-400 dark:text-slate-500 text-sm">
                    {isExpanded ? "▲" : "▼"}
                  </span>
                )}
              </button>

              {!isSigned && isExpanded && (
                <div className="px-4 pb-4 space-y-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-sm text-slate-700 dark:text-slate-300 pt-3 leading-relaxed">
                    {annex.summary}
                  </p>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-primary-500"
                      checked={isAcknowledged}
                      onChange={(e) =>
                        handleAcknowledge(annex.type, e.target.checked)
                      }
                    />
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                      {annex.label} — Ich habe zur Kenntnis genommen
                    </span>
                  </label>
                </div>
              )}
            </div>
          );
        })}

        {pendingAnnexes.length > 0 && (
          <div className="pt-2 space-y-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Unterschrift
            </p>

            <div className="space-y-2">
              <label
                htmlFor="annex-signer-name"
                className="block text-sm text-slate-600 dark:text-slate-400"
              >
                Name des Unterzeichners
              </label>
              <input
                id="annex-signer-name"
                type="text"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="Vor- und Nachname"
                className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setUseTypedSignature(false);
                  setShowSignaturePad(true);
                }}
                className={`flex-1 min-h-[44px] rounded-md text-sm font-medium border transition-colors ${
                  !useTypedSignature && showSignaturePad
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400"
                    : "border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                Handzeichnung
              </button>
              <button
                type="button"
                onClick={() => {
                  setUseTypedSignature(true);
                  setShowSignaturePad(false);
                  setDrawnSignature(null);
                }}
                className={`flex-1 min-h-[44px] rounded-md text-sm font-medium border transition-colors ${
                  useTypedSignature
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400"
                    : "border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                Name tippen
              </button>
            </div>

            {showSignaturePad && !useTypedSignature && !drawnSignature && (
              <SignaturePad
                onConfirm={(dataUrl) => {
                  setDrawnSignature(dataUrl);
                  setShowSignaturePad(false);
                }}
                onCancel={() => setShowSignaturePad(false)}
              />
            )}

            {drawnSignature && !useTypedSignature && (
              <div className="space-y-2">
                <div className="bg-slate-50 dark:bg-slate-800 rounded-md p-2 border border-slate-200 dark:border-slate-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={drawnSignature}
                    alt="Unterschrift"
                    className="max-h-16 w-auto"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDrawnSignature(null);
                    setShowSignaturePad(true);
                  }}
                  className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                >
                  Unterschrift neu zeichnen
                </button>
              </div>
            )}

            {useTypedSignature && signerName.trim() && (
              <div className="bg-slate-50 dark:bg-slate-800 rounded-md p-3 border border-slate-200 dark:border-slate-700">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                  Bestätigung durch Namenseingabe:
                </p>
                <p className="font-medium text-slate-900 dark:text-slate-100 italic">
                  {signerName}
                </p>
              </div>
            )}

            {submitError && (
              <p className="text-sm text-error-600 dark:text-error-400">
                {submitError}
              </p>
            )}

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={
                !allAcknowledged ||
                !signerName.trim() ||
                (!useTypedSignature && !drawnSignature) ||
                submitting
              }
              onClick={handleSubmit}
              type="button"
            >
              {submitting
                ? "Wird gespeichert…"
                : `${pendingAnnexes.filter((a) => acknowledged[a.type]).length} Anhang${
                    pendingAnnexes.filter((a) => acknowledged[a.type])
                      .length !== 1
                      ? "hänge"
                      : ""
                  } unterschreiben`}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

VertragAnnexSection.displayName = "VertragAnnexSection";
