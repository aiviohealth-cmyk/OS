"use client";

import { useQuery } from "@tanstack/react-query";
import { getOpenItems } from "@/lib/api/open-items";
import type { OpenItem } from "@/lib/api/open-items";

function formatEUR(cents: number) {
  return (cents / 100).toLocaleString("de-DE", {
    style: "currency",
    currency: "EUR",
  });
}

function OverdueBadge({ days }: { days: number }) {
  if (days <= 0) return <span className="text-xs text-green-600">Aktuell</span>;
  if (days <= 30)
    return (
      <span className="px-2 py-0.5 rounded text-xs bg-amber-100 text-amber-800">
        {days}d
      </span>
    );
  if (days <= 60)
    return (
      <span className="px-2 py-0.5 rounded text-xs bg-orange-100 text-orange-800">
        {days}d
      </span>
    );
  return (
    <span className="px-2 py-0.5 rounded text-xs bg-red-100 text-red-800">
      {days}d überfällig
    </span>
  );
}

function MatchBadge({ status }: { status?: string }) {
  if (status === "matched")
    return (
      <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-800">
        ✓ Abgeglichen
      </span>
    );
  if (status === "partial")
    return (
      <span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-800">
        Teilabgleich
      </span>
    );
  return (
    <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600">
      Offen
    </span>
  );
}

export function OpenItemsView() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["open-items"],
    queryFn: getOpenItems,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-16 text-slate-500">
        Wird geladen…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center py-16 gap-2">
        <p className="text-red-600">
          Offene Posten konnten nicht geladen werden.
        </p>
      </div>
    );
  }

  const items = data?.items ?? [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50 mb-3">
          Offene Posten
        </h1>

        {/* KPI Strip */}
        {data && (
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-red-50 rounded">
              <div className="text-xs text-slate-500">Gesamt offen</div>
              <div className="text-lg font-bold text-red-600">
                {formatEUR(data.totalOpenCents)}
              </div>
            </div>
            <div className="p-2 bg-green-50 rounded">
              <div className="text-xs text-slate-500">Eingegangen (Monat)</div>
              <div className="text-lg font-bold text-green-600">
                {formatEUR(data.totalReceivedThisMonthCents)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Aging Buckets */}
      {data?.buckets && data.buckets.length > 0 && (
        <div className="px-4 pt-4">
          <p className="text-xs font-medium text-slate-500 uppercase mb-2">
            Altersstruktur
          </p>
          <div className="grid grid-cols-4 gap-1">
            {data.buckets.map((b) => (
              <div
                key={b.label}
                className="bg-white rounded border border-slate-200 p-2 text-center"
              >
                <div className="text-xs text-slate-500">{b.label}</div>
                <div className="text-sm font-bold text-slate-800">
                  {b.count}
                </div>
                <div className="text-xs text-slate-500">
                  {formatEUR(b.totalOpenCents)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Items List */}
      <div className="px-4 py-4 space-y-2">
        <p className="text-xs text-slate-500">{items.length} offene Posten</p>
        {items.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            Keine offenen Posten.
          </div>
        ) : (
          items.map((item: OpenItem) => (
            <div
              key={item.invoiceId}
              className="bg-white rounded-lg border border-slate-200 p-3"
            >
              <div className="flex justify-between items-start mb-1">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.invoiceNumber}
                  </p>
                  {item.patientName && (
                    <p className="text-xs text-slate-500">{item.patientName}</p>
                  )}
                </div>
                <div className="text-sm font-bold text-slate-800">
                  {formatEUR(item.openCents)}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <OverdueBadge days={item.daysOverdue} />
                <MatchBadge status={item.matchStatus} />
                <span className="text-xs text-slate-400">
                  Fällig: {new Date(item.dueDate).toLocaleDateString("de-DE")}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
