"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { SectionCard, ProfileFormField, ProfileField } from "./SectionCard";
import type { ProfileStaff, ProfileStaffUpdateInput } from "@/lib/api/profile-staff";
import { updateProfileStaff } from "@/lib/api/profile-staff";
import { useToast } from "@/components/ui/Toaster";

interface Props {
  staff: ProfileStaff | null;
  loading: boolean;
  onUpdated: () => void;
}

export function PrivatadresseSection({ staff, loading, onUpdated }: Props) {
  const toast = useToast();
  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [street, setStreet] = React.useState("");
  const [houseNumber, setHouseNumber] = React.useState("");
  const [postalCode, setPostalCode] = React.useState("");
  const [city, setCity] = React.useState("");

  React.useEffect(() => {
    if (staff) {
      setStreet(staff.street || "");
      setHouseNumber(staff.houseNumber || "");
      setPostalCode(staff.postalCode || "");
      setCity(staff.city || "");
    }
  }, [staff]);

  const hasAddress = staff && (staff.street || staff.city);

  function startEdit() {
    if (staff) {
      setStreet(staff.street || "");
      setHouseNumber(staff.houseNumber || "");
      setPostalCode(staff.postalCode || "");
      setCity(staff.city || "");
    }
    setEditing(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const data: ProfileStaffUpdateInput = {
        street: street || null,
        houseNumber: houseNumber || null,
        postalCode: postalCode || null,
        city: city || null,
      };
      await updateProfileStaff(data);
      toast.success("Adresse gespeichert");
      setEditing(false);
      onUpdated();
    } catch {
      toast.error("Fehler beim Speichern der Adresse");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !staff) {
    return (
      <SectionCard title="Privatadresse" icon={<MapPin className="w-5 h-5" aria-hidden="true" />}>
        <p className="text-sm text-gray-400">Laden…</p>
      </SectionCard>
    );
  }

  if (!hasAddress) {
    return (
      <SectionCard
        title="Privatadresse"
        icon={<MapPin className="w-5 h-5" aria-hidden="true" />}
        editable
        editing={editing}
        onEdit={startEdit}
        onSave={handleSave}
        onCancel={() => setEditing(false)}
        saving={saving}
      >
        {editing ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <ProfileFormField label="Straße" htmlFor="adr-street">
                <input
                  id="adr-street"
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </ProfileFormField>
              <ProfileFormField label="Hausnummer" htmlFor="adr-hn">
                <input
                  id="adr-hn"
                  type="text"
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </ProfileFormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ProfileFormField label="PLZ" htmlFor="adr-plz">
                <input
                  id="adr-plz"
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </ProfileFormField>
              <ProfileFormField label="Ort" htmlFor="adr-ort">
                <input
                  id="adr-ort"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </ProfileFormField>
            </div>
            <p className="text-xs text-gray-400 italic">
              Ihre Adresse wird zur Tourenoptimierung genutzt.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <MapPin className="w-10 h-10 text-gray-300 mb-3" aria-hidden="true" />
            <p className="text-sm text-gray-500 mb-1">Keine Adresse hinterlegt</p>
            <p className="text-xs text-gray-400">
              Ihre Adresse wird zur Tourenoptimierung genutzt.
            </p>
          </div>
        )}
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Privatadresse"
      icon={<MapPin className="w-5 h-5" aria-hidden="true" />}
      editable
      editing={editing}
      onEdit={startEdit}
      onSave={handleSave}
      onCancel={() => setEditing(false)}
      saving={saving}
    >
      {editing ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <ProfileFormField label="Straße" htmlFor="adr-street-e">
              <input
                id="adr-street-e"
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            </ProfileFormField>
            <ProfileFormField label="Hausnummer" htmlFor="adr-hn-e">
              <input
                id="adr-hn-e"
                type="text"
                value={houseNumber}
                onChange={(e) => setHouseNumber(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            </ProfileFormField>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <ProfileFormField label="PLZ" htmlFor="adr-plz-e">
              <input
                id="adr-plz-e"
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            </ProfileFormField>
            <ProfileFormField label="Ort" htmlFor="adr-ort-e">
              <input
                id="adr-ort-e"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              />
            </ProfileFormField>
          </div>
          <p className="text-xs text-gray-400 italic">
            Ihre Adresse wird zur Tourenoptimierung genutzt.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <ProfileField
            label="Adresse"
            value={[staff?.street, staff?.houseNumber].filter(Boolean).join(" ") || "—"}
          />
          <ProfileField
            label="PLZ / Ort"
            value={[staff?.postalCode, staff?.city].filter(Boolean).join(" ") || "—"}
          />
        </div>
      )}
    </SectionCard>
  );
}
