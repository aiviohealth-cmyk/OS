"use client";

import type React from "react";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Badge } from "../atoms/Badge";
import { Modal } from "../molecules/Modal";
import {
  AddressAutocomplete,
  type AddressSelection,
} from "./AddressAutocomplete";
import { useCreatePatient, useKostentraeger } from "@/hooks/usePatients";
import { QrCamera } from "../leistungsplanung/VerordnungsQrScanner/QrCamera";

type Mode = "manual" | "qr" | "nfc";

const KOSTENTRAEGER_TYP_OPTIONS = [
  { value: "gkv", label: "GKV (Gesetzliche Krankenversicherung)" },
  { value: "pkv", label: "PKV (Private Krankenversicherung)" },
  { value: "beihilfe", label: "Beihilfe" },
  { value: "selbstzahler", label: "Selbstzahler" },
] as const;

interface ManualFormData {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  pflegeGrad: string;
  kostentraegerId: string;
  kostentraegerTyp: string;
  versichertenNummer: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  phone: string;
  hausarztName: string;
  addressDisplay: string;
  lat?: number;
  lng?: number;
}

const EMPTY_FORM: ManualFormData = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  pflegeGrad: "pg2",
  kostentraegerId: "",
  kostentraegerTyp: "gkv",
  versichertenNummer: "",
  street: "",
  houseNumber: "",
  postalCode: "",
  city: "",
  phone: "",
  hausarztName: "",
  addressDisplay: "",
};

const PFLEGEGRAD_OPTIONS = [
  { value: "pg0", label: "PG 0 (Beantragt)" },
  { value: "pg1", label: "Pflegegrad 1" },
  { value: "pg2", label: "Pflegegrad 2" },
  { value: "pg3", label: "Pflegegrad 3" },
  { value: "pg4", label: "Pflegegrad 4" },
  { value: "pg5", label: "Pflegegrad 5" },
];

interface ManualFormProps {
  onSuccess: (patientId: string) => void;
}

function ManualForm({ onSuccess }: ManualFormProps) {
  const [form, setForm] = useState<ManualFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ManualFormData, string>>
  >({});
  const { create, isPending } = useCreatePatient();
  const { kostentraeger } = useKostentraeger();

  const setField = (key: keyof ManualFormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleAddressSelect = (addr: AddressSelection) => {
    setForm((prev) => ({
      ...prev,
      street: addr.street,
      houseNumber: addr.houseNumber,
      postalCode: addr.postalCode,
      city: addr.city,
      addressDisplay: addr.displayName,
      lat: addr.lat,
      lng: addr.lng,
    }));
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof ManualFormData, string>> = {};
    if (!form.firstName.trim())
      newErrors.firstName = "Vorname ist erforderlich";
    if (!form.lastName.trim()) newErrors.lastName = "Nachname ist erforderlich";
    if (!form.dateOfBirth)
      newErrors.dateOfBirth = "Geburtsdatum ist erforderlich";
    if (!form.street.trim()) newErrors.street = "Straße ist erforderlich";
    if (!form.postalCode.trim()) newErrors.postalCode = "PLZ ist erforderlich";
    if (!form.city.trim()) newErrors.city = "Stadt ist erforderlich";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: Record<string, unknown> = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      dateOfBirth: form.dateOfBirth,
      pflegeGrad: form.pflegeGrad,
      street: form.street.trim(),
      houseNumber: form.houseNumber.trim(),
      postalCode: form.postalCode.trim(),
      city: form.city.trim(),
      kostentraegerTyp: form.kostentraegerTyp,
    };
    if (form.phone.trim()) payload.phone = form.phone.trim();
    if (form.kostentraegerId) payload.kostentraegerId = form.kostentraegerId;
    if (form.versichertenNummer.trim())
      payload.versichertenNummer = form.versichertenNummer.trim();
    if (form.hausarztName.trim())
      payload.hausarztName = form.hausarztName.trim();
    if (form.lat != null) payload.lat = form.lat;
    if (form.lng != null) payload.lng = form.lng;

    const patient = await create(payload);
    if (patient?.id) onSuccess(patient.id);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Input
          id="create-firstName"
          label="Vorname *"
          value={form.firstName}
          onChange={(e) => setField("firstName", e.target.value)}
          error={errors.firstName}
          autoFocus
        />
        <Input
          id="create-lastName"
          label="Nachname *"
          value={form.lastName}
          onChange={(e) => setField("lastName", e.target.value)}
          error={errors.lastName}
        />
      </div>

      <Input
        id="create-dob"
        label="Geburtsdatum *"
        type="date"
        value={form.dateOfBirth}
        onChange={(e) => setField("dateOfBirth", e.target.value)}
        error={errors.dateOfBirth}
      />

      <div>
        <label
          htmlFor="create-pflegeGrad"
          className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
        >
          Pflegegrad
        </label>
        <select
          id="create-pflegeGrad"
          value={form.pflegeGrad}
          onChange={(e) => setField("pflegeGrad", e.target.value)}
          className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {PFLEGEGRAD_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="create-kostentraegerTyp"
          className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
        >
          Kostenträger-Typ *
        </label>
        <select
          id="create-kostentraegerTyp"
          value={form.kostentraegerTyp}
          onChange={(e) => setField("kostentraegerTyp", e.target.value)}
          className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {KOSTENTRAEGER_TYP_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="create-kostentraeger"
          className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
        >
          Kostenträger
        </label>
        <select
          id="create-kostentraeger"
          value={form.kostentraegerId}
          onChange={(e) => setField("kostentraegerId", e.target.value)}
          className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">— Bitte wählen —</option>
          {kostentraeger.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      </div>

      <Input
        id="create-versNr"
        label="Versichertennummer"
        value={form.versichertenNummer}
        onChange={(e) => setField("versichertenNummer", e.target.value)}
      />

      <AddressAutocomplete
        id="create-address"
        label="Adresse *"
        value={form.addressDisplay}
        onChange={(val) => setField("addressDisplay", val)}
        onSelect={handleAddressSelect}
        error={errors.street ?? errors.city}
      />

      {/* Show parsed street fields after autocomplete */}
      {(form.street || form.houseNumber) && (
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <Input
              id="create-street"
              label="Straße"
              value={form.street}
              onChange={(e) => setField("street", e.target.value)}
              error={errors.street}
            />
          </div>
          <Input
            id="create-houseNr"
            label="Nr."
            value={form.houseNumber}
            onChange={(e) => setField("houseNumber", e.target.value)}
          />
        </div>
      )}
      {(form.postalCode || form.city) && (
        <div className="grid grid-cols-3 gap-2">
          <Input
            id="create-plz"
            label="PLZ"
            value={form.postalCode}
            onChange={(e) => setField("postalCode", e.target.value)}
            error={errors.postalCode}
          />
          <div className="col-span-2">
            <Input
              id="create-city"
              label="Stadt"
              value={form.city}
              onChange={(e) => setField("city", e.target.value)}
              error={errors.city}
            />
          </div>
        </div>
      )}

      <Input
        id="create-phone"
        label="Telefon"
        type="tel"
        value={form.phone}
        onChange={(e) => setField("phone", e.target.value)}
      />

      <Input
        id="create-hausarztName"
        label="Hausarzt Name (SGB V §37)"
        value={form.hausarztName}
        onChange={(e) => setField("hausarztName", e.target.value)}
      />

      <Button
        type="submit"
        fullWidth
        isLoading={isPending}
        disabled={isPending}
      >
        Klient anlegen
      </Button>
    </form>
  );
}

function QrScannerTab({ onClose }: { onClose: () => void }) {
  const [scanned, setScanned] = useState<string | null>(null);

  const handleScan = useCallback((content: string) => {
    setScanned(content);
  }, []);

  return (
    <div className="space-y-4">
      <p className="text-caption text-slate-600 dark:text-slate-400">
        Verordnungs-QR-Code scannen, um Patientendaten zu übernehmen.
      </p>
      {!scanned ? (
        <QrCamera onScan={handleScan} active={true} />
      ) : (
        <div className="space-y-3">
          <div className="rounded-md bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-700 p-3">
            <p className="text-caption font-medium text-success-900 dark:text-success-300">
              QR-Code erkannt
            </p>
            <p className="text-caption text-slate-600 dark:text-slate-400 mt-1 break-all">
              {scanned.slice(0, 80)}
              {scanned.length > 80 ? "…" : ""}
            </p>
          </div>
          <p className="text-caption text-slate-500 dark:text-slate-400">
            Vollständige Verordnungsverarbeitung wird in Phase 2 implementiert.
            Bitte Klient manuell anlegen.
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setScanned(null)}
          >
            Erneut scannen
          </Button>
        </div>
      )}
    </div>
  );
}

function NfcTab() {
  return (
    <div className="py-8 text-center space-y-4">
      <div className="text-5xl">📡</div>
      <div>
        <p className="text-body font-medium text-slate-900 dark:text-slate-50">
          NFC-Chip lesen
        </p>
        <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
          Klientendaten per NFC-Chip übernehmen
        </p>
      </div>
      <Badge variant="warning" size="md">
        Phase 2
      </Badge>
      <p className="text-caption text-slate-500 dark:text-slate-400">
        Diese Funktion wird in einer späteren Version verfügbar sein.
      </p>
    </div>
  );
}

interface CreatePatientModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreatePatientModal({
  isOpen,
  onClose,
}: CreatePatientModalProps) {
  const [mode, setMode] = useState<Mode>("manual");
  const router = useRouter();

  const handleSuccess = useCallback(
    (patientId: string) => {
      onClose();
      router.push(`/patients/${patientId}`);
    },
    [onClose, router],
  );

  const modes: { id: Mode; label: string }[] = [
    { id: "manual", label: "Manuell" },
    { id: "qr", label: "QR-Code" },
    { id: "nfc", label: "NFC" },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="+ Klient anlegen">
      <div className="space-y-4">
        {/* Mode selector */}
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-md p-1">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`flex-1 py-1.5 text-caption font-medium rounded transition-colors ${
                mode === m.id
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === "manual" && <ManualForm onSuccess={handleSuccess} />}
        {mode === "qr" && <QrScannerTab onClose={onClose} />}
        {mode === "nfc" && <NfcTab />}
      </div>
    </Modal>
  );
}
