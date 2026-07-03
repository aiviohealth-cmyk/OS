"use client";

import * as React from "react";
import { Phone } from "lucide-react";
import { SectionCard, ProfileFormField, ProfileField } from "./SectionCard";
import type { ProfileStaff, ProfileStaffUpdateInput } from "@/lib/api/profile-staff";
import { updateProfileStaff } from "@/lib/api/profile-staff";
import { useToast } from "@/components/ui/Toaster";

interface Props {
  staff: ProfileStaff | null;
  loading: boolean;
  onUpdated: () => void;
}

const SALUTATION_OPTIONS = [
  { value: "keine_angabe", label: "Keine Angabe" },
  { value: "herr", label: "Herr" },
  { value: "frau", label: "Frau" },
  { value: "divers", label: "Divers" },
];

export function KontaktdatenSection({ staff, loading, onUpdated }: Props) {
  const toast = useToast();
  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [salutation, setSalutation] = React.useState("");
  const [mobilePhone, setMobilePhone] = React.useState("");
  const [phone, setPhone] = React.useState("");

  React.useEffect(() => {
    if (staff) {
      setSalutation(staff.salutation || "keine_angabe");
      setMobilePhone(staff.mobilePhone || "");
      setPhone(staff.phone || "");
    }
  }, [staff]);

  function startEdit() {
    if (staff) {
      setSalutation(staff.salutation || "keine_angabe");
      setMobilePhone(staff.mobilePhone || "");
      setPhone(staff.phone || "");
    }
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const data: ProfileStaffUpdateInput = {
        salutation,
        mobilePhone: mobilePhone || null,
        phone: phone || null,
      };
      await updateProfileStaff(data);
      toast.success("Kontaktdaten gespeichert");
      setEditing(false);
      onUpdated();
    } catch {
      toast.error("Fehler beim Speichern der Kontaktdaten");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !staff) {
    return (
      <SectionCard title="Kontaktdaten" icon={<Phone className="w-5 h-5" aria-hidden="true" />}>
        <p className="text-sm text-gray-400">Laden…</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Kontaktdaten"
      icon={<Phone className="w-5 h-5" aria-hidden="true" />}
      editable
      editing={editing}
      onEdit={startEdit}
      onSave={handleSave}
      onCancel={() => setEditing(false)}
      saving={saving}
    >
      {editing ? (
        <div className="space-y-4">
          <ProfileFormField label="Anrede" htmlFor="kontakt-salutation">
            <select
              id="kontakt-salutation"
              value={salutation}
              onChange={(e) => setSalutation(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent bg-white"
            >
              {SALUTATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </ProfileFormField>
          <ProfileFormField label="Mobilnummer" htmlFor="kontakt-mobile">
            <input
              id="kontakt-mobile"
              type="tel"
              value={mobilePhone}
              onChange={(e) => setMobilePhone(e.target.value)}
              placeholder="+49 170 …"
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
            />
          </ProfileFormField>
          <ProfileFormField label="Telefon/Festnetz (optional)" htmlFor="kontakt-phone">
            <input
              id="kontakt-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+49 30 …"
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
            />
          </ProfileFormField>
        </div>
      ) : (
        <div className="space-y-3">
          <ProfileField
            label="Anrede"
            value={SALUTATION_OPTIONS.find((o) => o.value === staff?.salutation)?.label || "—"}
          />
          <ProfileField label="Mobilnummer" value={staff?.mobilePhone || "—"} />
          <ProfileField label="Telefon/Festnetz" value={staff?.phone || "—"} />
        </div>
      )}
    </SectionCard>
  );
}
