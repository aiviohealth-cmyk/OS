"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  dienstplanungApi,
  type AvailabilityEntry,
  type PrivateAppointment,
  type EmployeeDocument,
  type CreateAvailabilityPayload,
} from "@/lib/api/dienstplanung";
import { useStaff } from "@/hooks/useStaff";

const AVAILABILITY_TYPE_LABELS: Record<AvailabilityEntry["availabilityType"], string> = {
  available: "Verfügbar",
  unavailable: "Nicht verfügbar",
  vacation: "Urlaub",
  sick: "Krank",
  training: "Schulung",
  requested_off: "Freigewünscht",
};

const DOC_TYPE_LABELS: Record<string, string> = {
  arbeitsvertrag: "Arbeitsvertrag",
  lohnabrechnung: "Lohnabrechnung",
  bescheinigung: "Bescheinigung",
  other: "Sonstige",
};

function weekRange(offsetWeeks = 0): { dateFrom: string; dateTo: string } {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - now.getDay() + 1 + offsetWeeks * 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    dateFrom: monday.toISOString().slice(0, 10),
    dateTo: sunday.toISOString().slice(0, 10),
  };
}

function monthRange(): { dateFrom: string; dateTo: string } {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    dateFrom: first.toISOString().slice(0, 10),
    dateTo: last.toISOString().slice(0, 10),
  };
}

export function SelfServiceTab() {
  const [unlockedStaffId, setUnlockedStaffId] = useState<string | null>(null);

  if (!unlockedStaffId) {
    return <PinGate onUnlock={setUnlockedStaffId} />;
  }

  return <SelfServicePortal staffId={unlockedStaffId} onLogout={() => setUnlockedStaffId(null)} />;
}

// ─── PIN Gate ──────────────────────────────────────────────────────────────────

interface PinGateProps {
  onUnlock: (staffId: string) => void;
}

function PinGate({ onUnlock }: PinGateProps) {
  const { staff: staffMembers } = useStaff();
  const [staffId, setStaffId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  const verifyMutation = useMutation({
    mutationFn: () => dienstplanungApi.verifyPin(staffId, pin),
    onSuccess: (res) => {
      if (res.verified) {
        onUnlock(staffId);
      } else {
        setError("Falsche PIN. Bitte erneut versuchen.");
      }
    },
    onError: () => setError("Falsche PIN. Bitte erneut versuchen."),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!staffId || pin.length < 4) return;
    setError(null);
    verifyMutation.mutate();
  }

  return (
    <div className="max-w-sm mx-auto py-12">
      <div className="bg-white rounded-xl shadow border border-gray-100 p-8 space-y-6">
        <div className="text-center">
          <div className="text-4xl mb-2">🔐</div>
          <h2 className="text-xl font-semibold text-gray-900">Mitarbeiter Self-Service</h2>
          <p className="text-sm text-gray-500 mt-1">Bitte Mitarbeiter und PIN eingeben</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="staffSelect" className="block text-sm font-medium text-gray-700 mb-1">
              Mitarbeiter
            </label>
            <select
              id="staffSelect"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              required
            >
              <option value="">Mitarbeiter wählen…</option>
              {staffMembers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pinInput" className="block text-sm font-medium text-gray-700 mb-1">
              PIN (4–8 Stellen)
            </label>
            <input
              id="pinInput"
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4,8}"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="••••"
              required
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={!staffId || pin.length < 4 || verifyMutation.isPending}
            className="w-full py-2 px-4 bg-primary-600 text-white rounded-lg font-medium text-sm hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {verifyMutation.isPending ? "Prüfe PIN…" : "Anmelden"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Self-Service Portal ───────────────────────────────────────────────────────

interface PortalProps {
  staffId: string;
  onLogout: () => void;
}

type PortalSection = "verfuegbarkeiten" | "termine" | "dokumente";

function SelfServicePortal({ staffId, onLogout }: PortalProps) {
  const [section, setSection] = useState<PortalSection>("verfuegbarkeiten");

  const { data: settings } = useQuery({
    queryKey: ["self-service-settings"],
    queryFn: () => dienstplanungApi.getSettings(),
  });

  const availabilityEnabled = settings?.availabilityFeatureEnabled ?? true;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {availabilityEnabled && (
            <SectionTab
              active={section === "verfuegbarkeiten"}
              onClick={() => setSection("verfuegbarkeiten")}
              label="Verfügbarkeiten"
            />
          )}
          <SectionTab
            active={section === "termine"}
            onClick={() => setSection("termine")}
            label="Private Termine"
          />
          <SectionTab
            active={section === "dokumente"}
            onClick={() => setSection("dokumente")}
            label="Meine Dokumente"
          />
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="text-sm text-gray-500 hover:text-gray-700 underline"
        >
          Abmelden
        </button>
      </div>

      {section === "verfuegbarkeiten" && availabilityEnabled && (
        <AvailabilitySection staffId={staffId} />
      )}
      {section === "termine" && <PrivateTermineSection staffId={staffId} />}
      {section === "dokumente" && <DokumenteSection staffId={staffId} />}
    </div>
  );
}

function SectionTab({
  active,
  onClick,
  label,
}: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm font-medium ${
        active ? "bg-primary-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
      }`}
    >
      {label}
    </button>
  );
}

// ─── Verfügbarkeiten ───────────────────────────────────────────────────────────

function AvailabilitySection({ staffId }: { staffId: string }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showVacationModal, setShowVacationModal] = useState(false);
  const queryClient = useQueryClient();
  const { dateFrom, dateTo } = weekRange(weekOffset);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["availability", staffId, dateFrom, dateTo],
    queryFn: () => dienstplanungApi.getAvailability(staffId, dateFrom, dateTo),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dienstplanungApi.deleteAvailability(staffId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["availability", staffId] }),
  });

  const weekLabel =
    weekOffset === 0
      ? "Diese Woche"
      : weekOffset < 0
        ? `${Math.abs(weekOffset)} Woche(n) zurück`
        : `In ${weekOffset} Woche(n)`;

  const vacationEntries = entries.filter((e) => e.availabilityType === "vacation");
  const hasVacationRequests = vacationEntries.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-1 rounded hover:bg-gray-100 text-gray-600"
          >
            ‹
          </button>
          <span className="text-sm font-medium text-gray-700">{weekLabel}</span>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-1 rounded hover:bg-gray-100 text-gray-600"
          >
            ›
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowVacationModal(true)}
            className="px-3 py-1.5 bg-orange-500 text-white text-sm rounded-lg hover:bg-orange-600"
          >
            🌴 Urlaub beantragen
          </button>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="px-3 py-1.5 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
          >
            + Hinzufügen
          </button>
        </div>
      </div>

      {hasVacationRequests && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
          <div className="text-sm font-medium text-orange-900 mb-2">
            📋 Deine Urlaubsanträge ({vacationEntries.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {vacationEntries.map((entry) => (
              <div
                key={entry.id}
                className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded"
              >
                {new Date(entry.availabilityDate).toLocaleDateString("de-DE", {
                  day: "numeric",
                  month: "short",
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-6 text-gray-400">Wird geladen…</div>
      ) : entries.length === 0 ? (
        <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-lg">
          Keine Einträge für diese Woche.
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between bg-white rounded-lg border border-gray-100 px-4 py-3"
            >
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {new Date(entry.availabilityDate).toLocaleDateString("de-DE", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                  {" — "}
                  <span className="text-primary-600">
                    {AVAILABILITY_TYPE_LABELS[entry.availabilityType]}
                  </span>
                </div>
                {(entry.startTime || entry.endTime) && (
                  <div className="text-xs text-gray-500 mt-0.5">
                    {entry.startTime} – {entry.endTime}
                  </div>
                )}
                {entry.note && <div className="text-xs text-gray-400 mt-0.5">{entry.note}</div>}
              </div>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(entry.id)}
                disabled={deleteMutation.isPending}
                className="text-gray-400 hover:text-red-500 text-lg leading-none"
                aria-label="Löschen"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <AddAvailabilityModal
          staffId={staffId}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            queryClient.invalidateQueries({ queryKey: ["availability", staffId] });
          }}
        />
      )}

      {showVacationModal && (
        <VacationRequestModal
          staffId={staffId}
          onClose={() => setShowVacationModal(false)}
          onSaved={() => {
            setShowVacationModal(false);
            queryClient.invalidateQueries({ queryKey: ["availability", staffId] });
          }}
        />
      )}
    </div>
  );
}

function AddAvailabilityModal({
  staffId,
  onClose,
  onSaved,
}: { staffId: string; onClose: () => void; onSaved: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState<CreateAvailabilityPayload>({
    availabilityDate: today,
    availabilityType: "available",
  });
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => dienstplanungApi.createAvailability(staffId, form),
    onSuccess: onSaved,
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Verfügbarkeit hinzufügen</h3>

        <div className="space-y-3">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Datum</span>
            <input
              type="date"
              value={form.availabilityDate}
              onChange={(e) => setForm((f) => ({ ...f, availabilityDate: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Typ</span>
            <select
              value={form.availabilityType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  availabilityType: e.target.value as AvailabilityEntry["availabilityType"],
                }))
              }
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {Object.entries(AVAILABILITY_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex gap-3">
            <label className="block flex-1">
              <span className="text-sm font-medium text-gray-700">Von</span>
              <input
                type="time"
                value={form.startTime ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value || undefined }))}
                className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </label>
            <label className="block flex-1">
              <span className="text-sm font-medium text-gray-700">Bis</span>
              <input
                type="time"
                value={form.endTime ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value || undefined }))}
                className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Notiz (optional)</span>
            <input
              type="text"
              value={form.note ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value || undefined }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Optionale Bemerkung"
            />
          </label>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Speichern…" : "Speichern"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Vacation Request Modal ───────────────────────────────────────────────────

function VacationRequestModal({
  staffId,
  onClose,
  onSaved,
}: { staffId: string; onClose: () => void; onSaved: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState<{
    startDate: string;
    endDate: string;
    note: string;
  }>({
    startDate: today,
    endDate: today,
    note: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      const start = new Date(form.startDate);
      const end = new Date(form.endDate);
      const diff = end.getTime() - start.getTime();
      const days = Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;

      const promises = [];
      for (let i = 0; i < days; i++) {
        const date = new Date(start);
        date.setDate(date.getDate() + i);
        const dateStr = date.toISOString().slice(0, 10);
        promises.push(
          dienstplanungApi.createAvailability(staffId, {
            availabilityDate: dateStr,
            availabilityType: "vacation",
            note: form.note || undefined,
          })
        );
      }

      await Promise.all(promises);
    },
    onSuccess: () => {
      setSuccess(true);
      setTimeout(() => {
        onSaved();
      }, 1500);
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="text-center">
          <div className="text-4xl mb-2">🌴</div>
          <h3 className="text-lg font-semibold text-gray-900">Urlaub beantragen</h3>
          <p className="text-sm text-gray-500 mt-1">Wähle den Zeitraum für deinen Urlaub</p>
        </div>

        {success && (
          <div className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2 border border-green-200 text-center">
            ✓ Urlaubsantrag erfolgreich gestellt
          </div>
        )}

        <div className="space-y-3">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Erster Tag</span>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Letzter Tag</span>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              min={form.startDate}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Notiz (optional)</span>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="z.B. Familienurlaub"
            />
          </label>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !form.startDate}
            className="px-4 py-2 bg-orange-500 text-white text-sm rounded-lg hover:bg-orange-600 disabled:opacity-50"
          >
            {mutation.isPending ? "Wird beantragt…" : "Urlaub beantragen"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Private Termine ──────────────────────────────────────────────────────────

function PrivateTermineSection({ staffId }: { staffId: string }) {
  const [showModal, setShowModal] = useState(false);
  const queryClient = useQueryClient();
  const { dateFrom, dateTo } = monthRange();

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["private-appointments", staffId, dateFrom, dateTo],
    queryFn: () => dienstplanungApi.getPrivateAppointments(staffId, dateFrom, dateTo),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dienstplanungApi.deletePrivateAppointment(staffId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["private-appointments", staffId] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
        >
          + Termin hinzufügen
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-6 text-gray-400">Wird geladen…</div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-lg">
          Keine privaten Termine diesen Monat.
        </div>
      ) : (
        <div className="space-y-2">
          {appointments.map((appt) => (
            <div
              key={appt.id}
              className="flex items-center justify-between bg-white rounded-lg border border-gray-100 px-4 py-3"
            >
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {new Date(appt.appointmentDate).toLocaleDateString("de-DE", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                  {appt.title && ` — ${appt.title}`}
                </div>
                {appt.allDay ? (
                  <div className="text-xs text-gray-500 mt-0.5">Ganztägig</div>
                ) : appt.startTime || appt.endTime ? (
                  <div className="text-xs text-gray-500 mt-0.5">
                    {appt.startTime}
                    {appt.endTime ? ` – ${appt.endTime}` : ""}
                  </div>
                ) : null}
                {appt.note && <div className="text-xs text-gray-400 mt-0.5">{appt.note}</div>}
              </div>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(appt.id)}
                disabled={deleteMutation.isPending}
                className="text-gray-400 hover:text-red-500 text-lg leading-none"
                aria-label="Löschen"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <AddTerminModal
          staffId={staffId}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            queryClient.invalidateQueries({ queryKey: ["private-appointments", staffId] });
          }}
        />
      )}
    </div>
  );
}

function AddTerminModal({
  staffId,
  onClose,
  onSaved,
}: { staffId: string; onClose: () => void; onSaved: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    appointmentDate: today,
    startTime: "",
    endTime: "",
    allDay: false,
    title: "",
    note: "",
  });
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      dienstplanungApi.createPrivateAppointment(staffId, {
        appointmentDate: form.appointmentDate,
        startTime: form.allDay || !form.startTime ? undefined : form.startTime,
        endTime: form.allDay || !form.endTime ? undefined : form.endTime,
        allDay: form.allDay,
        title: form.title || undefined,
        note: form.note || undefined,
      }),
    onSuccess: onSaved,
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Privaten Termin hinzufügen</h3>

        <div className="space-y-3">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Datum</span>
            <input
              type="date"
              value={form.appointmentDate}
              onChange={(e) => setForm((f) => ({ ...f, appointmentDate: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={(e) => setForm((f) => ({ ...f, allDay: e.target.checked }))}
              className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm font-medium text-gray-700">Ganztägig</span>
          </label>

          {!form.allDay && (
            <div className="flex gap-3">
              <label className="block flex-1">
                <span className="text-sm font-medium text-gray-700">Von</span>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </label>
              <label className="block flex-1">
                <span className="text-sm font-medium text-gray-700">Bis</span>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </label>
            </div>
          )}

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Titel (optional)</span>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="z.B. Arzttermin"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Notiz (optional)</span>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Optionale Bemerkung"
            />
          </label>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Speichern…" : "Speichern"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Dokumente ────────────────────────────────────────────────────────────────

function DokumenteSection({ staffId }: { staffId: string }) {
  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["employee-documents", staffId],
    queryFn: () => dienstplanungApi.getEmployeeDocuments(staffId),
  });

  const downloadMutation = useMutation({
    mutationFn: (id: string) => dienstplanungApi.downloadDocument(id, staffId),
    onSuccess: (res) => {
      window.open(res.url, "_blank");
    },
  });

  const grouped = docs.reduce<Record<string, EmployeeDocument[]>>((acc, doc) => {
    const group = acc[doc.docType] ?? [];
    group.push(doc);
    acc[doc.docType] = group;
    return acc;
  }, {});

  if (isLoading) {
    return <div className="text-center py-6 text-gray-400">Wird geladen…</div>;
  }

  if (docs.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-lg">
        Keine Dokumente vorhanden.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([docType, docList]) => (
        <div key={docType}>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
            {DOC_TYPE_LABELS[docType] ?? docType}
          </h3>
          <div className="space-y-2">
            {docList.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between bg-white rounded-lg border border-gray-100 px-4 py-3"
              >
                <div>
                  <div className="text-sm font-medium text-gray-900">{doc.fileName}</div>
                  {(doc.year || doc.month) && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      {doc.month && `${String(doc.month).padStart(2, "0")}/`}
                      {doc.year}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => downloadMutation.mutate(doc.id)}
                  disabled={downloadMutation.isPending}
                  className="text-sm text-primary-600 hover:text-primary-800 font-medium"
                >
                  ⬇ Download
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
