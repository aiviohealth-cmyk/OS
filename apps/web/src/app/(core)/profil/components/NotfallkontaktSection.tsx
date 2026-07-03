"use client";

import * as React from "react";
import { Heart, Plus } from "lucide-react";
import { SectionCard, ProfileFormField } from "./SectionCard";
import type { ProfileStaff, ProfileStaffUpdateInput } from "@/lib/api/profile-staff";
import { updateProfileStaff } from "@/lib/api/profile-staff";
import { useToast } from "@/components/ui/Toaster";

interface Props {
  staff: ProfileStaff | null;
  loading: boolean;
  onUpdated: () => void;
}

export function NotfallkontaktSection({ staff, loading, onUpdated }: Props) {
  const toast = useToast();
  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [relationship, setRelationship] = React.useState("");
  const [emergencyPhone, setEmergencyPhone] = React.useState("");

  React.useEffect(() => {
    if (staff?.emergencyContact) {
      setName(staff.emergencyContact.name || "");
      setRelationship(staff.emergencyContact.relationship || "");
      setEmergencyPhone(staff.emergencyContact.phone || "");
    }
  }, [staff]);

  const hasContact = staff?.emergencyContact?.name || staff?.emergencyContact?.phone;

  function startEdit() {
    if (staff?.emergencyContact) {
      setName(staff.emergencyContact.name || "");
      setRelationship(staff.emergencyContact.relationship || "");
      setEmergencyPhone(staff.emergencyContact.phone || "");
    }
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const data: ProfileStaffUpdateInput = {
        emergencyContact: name ? { name, relationship, phone: emergencyPhone } : null,
      };
      await updateProfileStaff(data);
      toast.success("Notfallkontakt gespeichert");
      setEditing(false);
      onUpdated();
    } catch {
      toast.error("Fehler beim Speichern des Notfallkontakts");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !staff) {
    return (
      <SectionCard title="Notfallkontakt" icon={<Heart className="w-5 h-5" aria-hidden="true" />}>
        <p className="text-sm text-gray-400">Laden…</p>
      </SectionCard>
    );
  }

  if (!hasContact) {
    return (
      <SectionCard
        title="Notfallkontakt"
        icon={<Heart className="w-5 h-5" aria-hidden="true" />}
        editable
        editing={editing}
        onEdit={startEdit}
        onSave={handleSave}
        onCancel={() => setEditing(false)}
        saving={saving}
      >
        {editing ? (
          <div className="space-y-4">
            <ProfileFormField label="Name" htmlFor="ec-name">
              <input
                id="ec-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Max Mustermann"
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            </ProfileFormField>
            <div className="grid grid-cols-2 gap-4">
              <ProfileFormField label="Beziehung" htmlFor="ec-rel">
                <input
                  id="ec-rel"
                  type="text"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="z.B. Ehepartner"
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </ProfileFormField>
              <ProfileFormField label="Telefon" htmlFor="ec-phone">
                <input
                  id="ec-phone"
                  type="tel"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  placeholder="+49 …"
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </ProfileFormField>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center bg-[var(--brand-mist)] rounded-lg border-2 border-dashed border-gray-300">
            <Heart className="w-10 h-10 text-gray-300 mb-3" aria-hidden="true" />
            <p className="text-sm text-gray-500 font-medium mb-1">Kein Notfallkontakt hinterlegt</p>
            <p className="text-xs text-gray-400 mb-4 max-w-xs">
              Für den Fall einer Notsituation empfehlen wir, eine Kontaktperson zu hinterlegen.
            </p>
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[var(--brand-ink)] text-white text-sm font-semibold rounded-lg hover:bg-[var(--brand-slate)] transition-colors min-h-[44px] min-w-[44px] focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Notfallkontakt hinzufügen
            </button>
          </div>
        )}
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Notfallkontakt"
      icon={<Heart className="w-5 h-5" aria-hidden="true" />}
      editable
      editing={editing}
      onEdit={startEdit}
      onSave={handleSave}
      onCancel={() => setEditing(false)}
      saving={saving}
    >
      {editing ? (
        <div className="space-y-4">
          <ProfileFormField label="Name" htmlFor="ec-name-e">
            <input
              id="ec-name-e"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
            />
          </ProfileFormField>
          <div className="grid grid-cols-2 gap-4">
            <ProfileFormField label="Beziehung" htmlFor="ec-rel-e">
              <input
                id="ec-rel-e"
                type="text"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            </ProfileFormField>
            <ProfileFormField label="Telefon" htmlFor="ec-phone-e">
              <input
                id="ec-phone-e"
                type="tel"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            </ProfileFormField>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-[var(--brand-ink)] font-medium">
              {staff?.emergencyContact?.name || "—"}
            </span>
            {staff?.emergencyContact?.relationship && (
              <span className="text-xs text-gray-400">({staff.emergencyContact.relationship})</span>
            )}
          </div>
          <span className="block text-xs text-gray-400">
            {staff?.emergencyContact?.phone || "—"}
          </span>
        </div>
      )}
    </SectionCard>
  );
}
