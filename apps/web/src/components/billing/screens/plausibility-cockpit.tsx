// @ts-nocheck
import React, { useState } from "react";
import { billingClient, type PlausibilityResult } from "@/lib/api/billing";
import { useQuery, useMutation } from "@tanstack/react-query";

interface PlausibilityCockpitProps {
  claimId: string;
  onResolved?: () => void;
  onCancel?: () => void;
}

export function PlausibilityCockpit({
  claimId,
  onResolved,
  onCancel,
}: PlausibilityCockpitProps) {
  const [expandedErrorId, setExpandedErrorId] = useState<string | null>(null);
  const [overrideReasons, setOverrideReasons] = useState<
    Record<string, string>
  >({});

  // Fetch plausibility errors
  const {
    data: errors,
    refetch: refetchErrors,
    isLoading,
  } = useQuery({
    queryKey: ["plausibility-errors", claimId],
    queryFn: async () => {
      const response = await billingClient.getClaimPlausibility(claimId);
      return response.data;
    },
  });

  // Resolve error mutation
  const resolveMutation = useMutation({
    mutationFn: async (resultId: string) => {
      const reason = overrideReasons[resultId];
      if (!reason) throw new Error("Override reason required");
      await billingClient.resolvePlausibilityError(claimId, resultId, reason);
    },
    onSuccess: async () => {
      await refetchErrors();
      setOverrideReasons({});
    },
  });

  const errorCountByServerity = errors?.reduce(
    (acc, error) => {
      if (error.severity === "error") acc.errors++;
      else if (error.severity === "warning") acc.warnings++;
      else acc.info++;
      return acc;
    },
    { errors: 0, warnings: 0, info: 0 },
  ) || { errors: 0, warnings: 0, info: 0 };

  const resolvedCount = errors?.filter((e) => e.resolvedAt).length || 0;
  const totalCount = errors?.length || 0;
  const progressPercent =
    totalCount > 0 ? (resolvedCount / totalCount) * 100 : 0;

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "error":
        return "🔴 Fehler";
      case "warning":
        return "🟡 Warnung";
      case "info":
        return "ℹ️ Info";
      default:
        return severity;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "error":
        return "bg-red-100 border-red-300";
      case "warning":
        return "bg-amber-100 border-amber-300";
      case "info":
        return "bg-blue-100 border-blue-300";
      default:
        return "bg-gray-100 border-gray-300";
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold">Plausibilitätsprüfung</h2>
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-500 hover:text-gray-700 text-xl"
          >
            ✕
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mb-3">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-700">
              {resolvedCount}/{totalCount} gelöst
            </span>
            <span className="text-gray-600">
              {Math.round(progressPercent)}%
            </span>
          </div>
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Error Summary */}
        <div className="flex gap-2 text-sm">
          {errorCountByServerity.errors > 0 && (
            <span className="px-2 py-1 bg-red-100 text-red-700 rounded">
              {errorCountByServerity.errors} Fehler
            </span>
          )}
          {errorCountByServerity.warnings > 0 && (
            <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded">
              {errorCountByServerity.warnings} Warnungen
            </span>
          )}
          {errorCountByServerity.info > 0 && (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">
              {errorCountByServerity.info} Infos
            </span>
          )}
        </div>
      </div>

      {/* Error List */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && <div className="text-center text-gray-500">Laden...</div>}

        {errors && errors.length === 0 && (
          <div className="text-center text-green-600 py-8">
            ✓ Keine Fehler gefunden
          </div>
        )}

        <div className="space-y-2">
          {errors?.map((error) => (
            <div
              key={error.id}
              className={`p-3 border rounded-lg transition ${getSeverityColor(error.severity)}`}
            >
              {/* Error Summary */}
              <button
                type="button"
                onClick={() =>
                  setExpandedErrorId(
                    expandedErrorId === error.id ? null : error.id,
                  )
                }
                className="w-full text-left flex items-start justify-between"
              >
                <div className="flex-1">
                  <div className="font-medium text-gray-900">
                    {getSeverityBadge(error.severity)}
                  </div>
                  <div className="text-sm text-gray-700 mt-1">
                    {error.message}
                  </div>
                  {error.affectedPositions &&
                    error.affectedPositions.length > 0 && (
                      <div className="text-xs text-gray-600 mt-1">
                        Betroffene Positionen:{" "}
                        {error.affectedPositions.join(", ")}
                      </div>
                    )}
                </div>
                <span className="text-gray-500 ml-2">
                  {expandedErrorId === error.id ? "▼" : "▶"}
                </span>
              </button>

              {/* Expanded Options */}
              {expandedErrorId === error.id && !error.resolvedAt && (
                <div className="mt-3 pt-3 border-t border-current border-opacity-20">
                  {/* biome-ignore lint/a11y/noLabelWithoutControl: label for adjacent sibling textarea below */}
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Begründung für Übersteurung:
                  </label>
                  <textarea
                    value={overrideReasons[error.id] || ""}
                    onChange={(e) =>
                      setOverrideReasons({
                        ...overrideReasons,
                        [error.id]: e.target.value,
                      })
                    }
                    placeholder="Beispiel: Arztliche Anordnung..."
                    className="w-full px-2 py-2 text-sm border border-gray-300 rounded resize-none"
                    rows={2}
                  />
                  <button
                    type="button"
                    onClick={() => resolveMutation.mutate(error.id)}
                    disabled={
                      !overrideReasons[error.id] || resolveMutation.isPending
                    }
                    className="mt-2 w-full px-3 py-2 bg-blue-500 text-white text-sm font-medium rounded hover:bg-blue-600 disabled:opacity-50"
                  >
                    {resolveMutation.isPending
                      ? "Wird gespeichert..."
                      : "Übersteuern"}
                  </button>
                </div>
              )}

              {/* Resolved Indicator */}
              {error.resolvedAt && (
                <div className="mt-2 text-xs text-gray-600">
                  ✓ Gelöst am{" "}
                  {new Date(error.resolvedAt).toLocaleDateString("de-DE")}
                  {error.overrideReason && (
                    <div className="mt-1 italic">{error.overrideReason}</div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-gray-200 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded hover:bg-gray-300"
        >
          Abbrechen
        </button>
        <button
          type="button"
          onClick={onResolved}
          disabled={errors?.some((e) => !e.resolvedAt) || errors?.length === 0}
          className="flex-1 px-4 py-2 bg-green-500 text-white font-medium rounded hover:bg-green-600 disabled:opacity-50"
        >
          Periode abschließen
        </button>
      </div>
    </div>
  );
}
