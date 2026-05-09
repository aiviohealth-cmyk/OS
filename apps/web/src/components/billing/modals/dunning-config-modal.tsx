"use client";

import { useState, useEffect } from "react";
import type { DunningConfig } from "@/lib/api/dunning";
import { useDunningConfig, useUpdateDunningConfig } from "@/hooks/useDunning";

interface DunningConfigModalProps {
  open: boolean;
  onClose: () => void;
}

const DAYS_OPTIONS = [3, 5, 7, 10, 14, 21, 30, 45, 60, 90];

export function DunningConfigModal({ open, onClose }: DunningConfigModalProps) {
  const { data: config, isLoading } = useDunningConfig();
  const updateConfig = useUpdateDunningConfig();

  const [form, setForm] = useState<DunningConfig>({
    enabled: true,
    level1DaysAfterDue: 7,
    level2DaysAfterDue: 21,
    level3DaysAfterDue: 45,
    level2FeePct: 1.5,
  });

  useEffect(() => {
    if (config) setForm(config);
  }, [config]);

  const handleSave = async () => {
    await updateConfig.mutateAsync(form);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-800 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-700 px-5 py-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Mahnwesen-Einstellungen
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none"
            aria-label="Schließen"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-5 space-y-5">
          {isLoading ? (
            <div className="text-center text-gray-500 py-4">Laden…</div>
          ) : (
            <>
              {/* Enable toggle */}
              <label className="flex items-center gap-3 cursor-pointer">
                <div className="relative">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={form.enabled}
                    onChange={(e) =>
                      setForm({ ...form, enabled: e.target.checked })
                    }
                  />
                  <div className="w-10 h-6 rounded-full bg-gray-300 peer-checked:bg-primary-500 transition-colors" />
                  <div className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
                </div>
                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  Mahnwesen aktiv
                </span>
              </label>

              <div className="space-y-3">
                {/* Level 1 */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Stufe 1
                    </span>
                    <span className="ml-2 text-xs text-gray-500">(E-Mail)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">nach</span>
                    <select
                      className="border border-gray-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 dark:text-white"
                      value={form.level1DaysAfterDue}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          level1DaysAfterDue: Number(e.target.value),
                        })
                      }
                    >
                      {DAYS_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <span className="text-sm text-gray-500">Tagen</span>
                  </div>
                </div>

                {/* Level 2 */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Stufe 2
                    </span>
                    <span className="ml-2 text-xs text-gray-500">(Post)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">nach</span>
                    <select
                      className="border border-gray-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 dark:text-white"
                      value={form.level2DaysAfterDue}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          level2DaysAfterDue: Number(e.target.value),
                        })
                      }
                    >
                      {DAYS_OPTIONS.filter(
                        (d) => d > form.level1DaysAfterDue,
                      ).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <span className="text-sm text-gray-500">Tagen</span>
                  </div>
                </div>

                {/* Level 3 */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Stufe 3
                    </span>
                    <span className="ml-2 text-xs text-gray-500">
                      (Inkasso)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">nach</span>
                    <select
                      className="border border-gray-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 dark:text-white"
                      value={form.level3DaysAfterDue}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          level3DaysAfterDue: Number(e.target.value),
                        })
                      }
                    >
                      {DAYS_OPTIONS.filter(
                        (d) => d > form.level2DaysAfterDue,
                      ).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <span className="text-sm text-gray-500">Tagen</span>
                  </div>
                </div>
              </div>

              {/* Level 2 fee */}
              <div className="border-t border-gray-100 dark:border-slate-700 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Gebühr Stufe 2
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      className="w-20 border border-gray-300 dark:border-slate-600 rounded px-2 py-1 text-sm text-right bg-white dark:bg-slate-700 dark:text-white"
                      value={form.level2FeePct}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          level2FeePct: Math.max(0, Number(e.target.value)),
                        })
                      }
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 justify-end border-t border-gray-200 dark:border-slate-700 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={updateConfig.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-500 rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-60"
          >
            {updateConfig.isPending ? "Speichern…" : "Speichern"}
          </button>
        </div>
      </div>
    </div>
  );
}
