"use client";

import * as React from "react";
import { User } from "lucide-react";
import { SectionCard, ProfileFormField, ProfileField } from "./SectionCard";
import type { ProfileStaff, ProfileStaffUpdateInput } from "@/lib/api/profile-staff";
import { updateProfileStaff } from "@/lib/api/profile-staff";
import { useToast } from "@/components/ui/Toaster";
import { LanguageMultiSelect } from "@/components/molecules/LanguageMultiSelect";

interface Props {
  staff: ProfileStaff | null;
  loading: boolean;
  onUpdated: () => void;
}

const GENDER_OPTIONS = [
  { value: "", label: "Keine Angabe" },
  { value: "male", label: "Männlich" },
  { value: "female", label: "Weiblich" },
  { value: "other", label: "Divers" },
];

export function PersoenlicheAngabenSection({ staff, loading, onUpdated }: Props) {
  const toast = useToast();
  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [gender, setGender] = React.useState("");
  const [languages, setLanguages] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (staff) {
      setGender(staff.gender || "");
      setLanguages(staff.languages || []);
    }
  }, [staff]);

  function startEdit() {
    if (staff) {
      setGender(staff.gender || "");
      setLanguages(staff.languages || []);
    }
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const data: ProfileStaffUpdateInput = {
        gender: gender || null,
        languages,
      };
      await updateProfileStaff(data);
      toast.success("Persönliche Angaben gespeichert");
      setEditing(false);
      onUpdated();
    } catch {
      toast.error("Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !staff) {
    return (
      <SectionCard
        title="Persönliche Angaben"
        icon={<User className="w-5 h-5" aria-hidden="true" />}
      >
        <p className="text-sm text-gray-400">Laden…</p>
      </SectionCard>
    );
  }

  const genderLabel = GENDER_OPTIONS.find((o) => o.value === staff?.gender)?.label || "—";

  return (
    <SectionCard
      title="Persönliche Angaben"
      icon={<User className="w-5 h-5" aria-hidden="true" />}
      editable
      editing={editing}
      onEdit={startEdit}
      onSave={handleSave}
      onCancel={() => setEditing(false)}
      saving={saving}
    >
      {editing ? (
        <div className="space-y-4">
          <ProfileFormField label="Geschlecht" htmlFor="pa-gender">
            <select
              id="pa-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent bg-white"
            >
              {GENDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </ProfileFormField>
          <ProfileFormField label="Sprachkenntnisse" htmlFor="pa-languages">
            <LanguageMultiSelect value={languages} onChange={setLanguages} />
          </ProfileFormField>
        </div>
      ) : (
        <div className="space-y-3">
          <ProfileField label="Geschlecht" value={genderLabel} />
          {staff?.languages && staff.languages.length > 0 && (
            <div>
              <span className="block text-xs text-gray-400 mb-0.5">Sprachkenntnisse</span>
              <div className="flex flex-wrap gap-1.5">
                {staff.languages.map((lang) => (
                  <span
                    key={lang}
                    className="px-2 py-0.5 text-xs bg-[var(--brand-mist)] text-[var(--brand-ink)] rounded-full"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div>
            <span className="block text-xs text-gray-400 mb-0.5">Geburtsdatum</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-[var(--brand-ink)] font-medium">
                {staff?.dateOfBirth ? new Date(staff.dateOfBirth).toLocaleDateString("de-DE") : "—"}
              </span>
              <span className="text-xs text-gray-400 italic">
                Für Korrekturen PDL/GF kontaktieren
              </span>
            </div>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
