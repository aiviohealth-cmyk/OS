"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Plus, Trash2, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { showTelephoneToast } from "./TelephoneToast";
import type { ContactType, AuthLevel, TreatmentMode, PhoneNumber } from "./contacts-types";
import { CONTACT_TYPES, AUTH_OPTIONS, TREATMENT_OPTIONS } from "./contacts-types";

interface ContactCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (name: string) => void;
}

export function ContactCreateModal({ isOpen, onClose, onCreated }: ContactCreateModalProps) {
  const [type, setType] = useState<ContactType>("practice");
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [phoneNumbers, setPhoneNumbers] = useState<PhoneNumber[]>([
    { id: crypto.randomUUID(), value: "" },
  ]);
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [customerNumber, setCustomerNumber] = useState("");
  const [password, setPassword] = useState("");
  const [authLevel, setAuthLevel] = useState<AuthLevel>("none");
  const [hintForMira, setHintForMira] = useState("");
  const [treatmentMode, setTreatmentMode] = useState<TreatmentMode>("standard");
  const [directPerson, setDirectPerson] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    const dialog = isDesktop ? dialogRef.current : mobileDialogRef.current;
    if (!dialog) return;
    const focusable = dialog.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const focusableEls = [
        ...dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ),
      ];
      if (focusableEls.length === 0) return;
      const first = focusableEls[0]!;
      const last = focusableEls[focusableEls.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", trap);
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Bitte gib Vor- und Nachnamen ein.";
    if (phoneNumbers.length === 0 || phoneNumbers.every((p) => !p.value.trim()))
      newErrors.phone = "Mindestens eine Telefonnummer ist erforderlich.";
    for (const p of phoneNumbers) {
      if (p.value.trim() && !/^[\d\s+\-()/]{6,}$/.test(p.value.trim())) {
        newErrors.phone = "Bitte gib eine gültige Telefonnummer ein (z. B. +49 170 1234567).";
      }
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      newErrors.email = "Bitte gib eine gültige E-Mail-Adresse ein.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [name, phoneNumbers, email]);

  const handleSubmit = useCallback(() => {
    if (!validate()) return;
    onCreated?.(name);
    showTelephoneToast({
      message: `Kontakt „${name}" angelegt.`,
      type: "mechanical",
      action: { label: "Öffnen", onClick: () => {} },
    });
    onClose();
  }, [validate, name, onCreated, onClose]);

  const addPhoneNumber = () => {
    setPhoneNumbers([...phoneNumbers, { id: crypto.randomUUID(), value: "" }]);
  };

  const removePhoneNumber = (id: string) => {
    if (phoneNumbers.length <= 1) return;
    setPhoneNumbers(phoneNumbers.filter((p) => p.id !== id));
  };

  const updatePhoneNumber = (id: string, value: string) => {
    setPhoneNumbers(phoneNumbers.map((p) => (p.id === id ? { ...p, value } : p)));
  };

  if (!isOpen) return null;

  const renderForm = (mobile: boolean) => (
    <>
      {/* Typ — Segmented Control on Desktop/Tablet, Select on Mobile */}
      <div className="flex flex-col gap-[6px]">
        <span className="text-[13px] font-medium text-[#374151]">Typ</span>
        {mobile ? (
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ContactType)}
            className="w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none h-[44px] px-[10px]"
          >
            {CONTACT_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <div
            className="flex flex-wrap gap-[2px] p-[3px] bg-[#F3F4F6] rounded-[8px]"
            role="radiogroup"
            aria-label="Typ"
          >
            {CONTACT_TYPES.map((opt) => {
              const selected = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  // biome-ignore lint/a11y/useSemanticElements: custom segmented control
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setType(opt.value)}
                  className={`h-[34px] px-[14px] rounded-[6px] text-[13px] font-medium transition-all ${
                    selected
                      ? "bg-white text-[#0A0A0F] shadow-[0_1px_2px_rgba(10,10,15,.08)] font-semibold"
                      : "text-[#374151] hover:text-[#0A0A0F]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Name + Organisation (Desktop 2-col) */}
      <div
        className={`${mobile ? "flex flex-col gap-[16px]" : "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[16px]"}`}
      >
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="ccm-name" className="text-[13px] font-medium text-[#374151]">
            Name <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="ccm-name"
            type="text"
            placeholder="Vor- und Nachname"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`w-full rounded-[6px] border bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
              errors.name ? "border-[#DC2626] border-2" : "border-[#D1D5DB]"
            } ${mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"}`}
          />
          {errors.name && <span className="text-[12px] text-[#DC2626]">{errors.name}</span>}
        </div>
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="ccm-org" className="text-[13px] font-medium text-[#374151]">
            Organisation
          </label>
          <input
            id="ccm-org"
            type="text"
            placeholder="z. B. Praxis Dr. Meier, Apotheke, AOK"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
              mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
            }`}
          />
        </div>
      </div>

      {/* Telefonnummern */}
      <div className="flex flex-col gap-[8px]">
        <span className="text-[13px] font-medium text-[#374151]">
          Telefonnummern <span className="text-[#B91C1C]">*</span>
        </span>
        {phoneNumbers.map((phone, idx) => (
          <div key={phone.id} className="flex items-center gap-[8px]">
            <input
              type="tel"
              placeholder="+49 …"
              value={phone.value}
              onChange={(e) => updatePhoneNumber(phone.id, e.target.value)}
              className={`flex-1 rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
            <button
              type="button"
              onClick={() => removePhoneNumber(phone.id)}
              className={`flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors text-[#6B7280] ${
                mobile ? "w-[44px] h-[44px]" : "w-[32px] h-[32px]"
              }`}
              aria-label="Nummer entfernen"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {errors.phone && <span className="text-[12px] text-[#DC2626]">{errors.phone}</span>}
        <div className="flex">
          <Button
            variant="ghost"
            size="sm"
            className="h-[28px] text-[13px] gap-1"
            onClick={addPhoneNumber}
          >
            <Plus className="w-3.5 h-3.5" />
            Nummer hinzufügen
          </Button>
        </div>
      </div>

      {/* E-Mail + Adresse */}
      <div
        className={mobile ? "flex flex-col gap-[16px]" : "grid grid-cols-[1fr_1.3fr] gap-[16px]"}
      >
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="ccm-email" className="text-[13px] font-medium text-[#374151]">
            E-Mail
          </label>
          <input
            id="ccm-email"
            type="email"
            placeholder="name@beispiel.de"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full rounded-[6px] border bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
              errors.email ? "border-[#DC2626] border-2" : "border-[#D1D5DB]"
            } ${mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"}`}
          />
          {errors.email && <span className="text-[12px] text-[#DC2626]">{errors.email}</span>}
        </div>
        <div className="flex flex-col gap-[6px]">
          <label htmlFor="ccm-address" className="text-[13px] font-medium text-[#374151]">
            Adresse
          </label>
          <input
            id="ccm-address"
            type="text"
            placeholder="Straße Hausnummer, PLZ Ort"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
              mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
            }`}
          />
        </div>
      </div>

      {/* Wissensmerkmale */}
      <div className="flex flex-col gap-[8px]">
        <div>
          <div className="text-[13px] font-medium text-[#374151]">
            Wissensmerkmale zur Identitätsprüfung
          </div>
          <div className="text-[12px] text-[#6B7280] mt-[2px] leading-[1.4]">
            Mira fragt eines davon ab, bevor sie Auskunft zu Einsätzen oder Gesundheitsdaten gibt.
            Mindestens eines für „verifiziert".
          </div>
        </div>
        <div
          className={mobile ? "flex flex-col gap-[12px]" : "grid grid-cols-[1fr_1fr] gap-[16px]"}
        >
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="ccm-birth" className="text-[13px] font-medium text-[#374151]">
              Geburtsdatum der Klient:in
            </label>
            <input
              id="ccm-birth"
              type="text"
              placeholder="TT.MM.JJJJ"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="ccm-customer" className="text-[13px] font-medium text-[#374151]">
              Kundennummer
            </label>
            <input
              id="ccm-customer"
              type="text"
              placeholder="z. B. K-2041"
              value={customerNumber}
              onChange={(e) => setCustomerNumber(e.target.value)}
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="ccm-pw" className="text-[13px] font-medium text-[#374151]">
              Individuelles Kennwort
            </label>
            <input
              id="ccm-pw"
              type="text"
              placeholder="Wird beim Anruf abgefragt"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="ccm-auth" className="text-[13px] font-medium text-[#374151]">
              Berechtigung
            </label>
            <select
              id="ccm-auth"
              value={authLevel}
              onChange={(e) => setAuthLevel(e.target.value as AuthLevel)}
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            >
              {AUTH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Hinweis für Mira */}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="ccm-hint" className="text-[13px] font-medium text-[#374151]">
          Hinweis für Mira
        </label>
        <textarea
          id="ccm-hint"
          rows={2}
          placeholder="z. B. Ruft meist wegen Verordnungen an, immer Rückruf über die PDL."
          value={hintForMira}
          onChange={(e) => setHintForMira(e.target.value)}
          className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none resize-none ${
            mobile ? "h-auto min-h-[80px]" : "h-auto min-h-[60px]"
          } p-[10px]`}
        />
      </div>

      {/* Behandlung durch Mira */}
      <div className="flex flex-col gap-[8px]">
        <span className="text-[13px] font-medium text-[#374151]">Behandlung durch Mira</span>
        <div
          className="flex flex-col gap-[6px]"
          role="radiogroup"
          aria-label="Behandlung durch Mira"
        >
          {TREATMENT_OPTIONS.map((opt) => {
            const selected = treatmentMode === opt.value;
            return (
              <div
                key={opt.value}
                // biome-ignore lint/a11y/useSemanticElements: styled radio div, cannot use native input
                role="radio"
                aria-checked={selected}
                tabIndex={0}
                onClick={() => setTreatmentMode(opt.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setTreatmentMode(opt.value);
                  }
                }}
                className={`flex items-start gap-[10px] p-[10px_12px] rounded-[8px] border cursor-pointer transition-colors text-left w-full ${
                  selected
                    ? "border-[#0A0A0F] bg-[#F5F7FA]"
                    : "border-[#E5E7EB] bg-white hover:border-[#D1D5DB]"
                }`}
              >
                <div
                  className={`w-[16px] h-[16px] rounded-full border-2 shrink-0 mt-[2px] flex items-center justify-center ${
                    selected ? "border-[#0A0A0F]" : "border-[#D1D5DB]"
                  }`}
                >
                  {selected && <div className="w-[8px] h-[8px] rounded-full bg-[#0A0A0F]" />}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[14px] font-medium text-[#0A0A0F]">{opt.label}</span>
                  <div className="text-[12px] text-[#6B7280] mt-[2px] leading-[1.4]">{opt.sub}</div>
                  {selected && opt.value === "direct" && (
                    <div className="mt-[8px] flex items-center gap-[8px] p-[8px_10px] bg-white rounded-[6px] border border-[#E5E7EB]">
                      <div className="w-[22px] h-[22px] rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[10px] font-semibold shrink-0">
                        A
                      </div>
                      <span className="text-[13px] text-[#0A0A0F] flex-1">
                        {directPerson || "Anna Schmidt · PDL"}
                      </span>
                      <ChevronDown className="w-4 h-4 text-[#6B7280]" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Dialog */}
      <dialog
        ref={dialogRef}
        className="hidden md:flex fixed inset-0 z-50 items-center justify-center"
        aria-modal="true"
        aria-labelledby="ccm-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="fixed inset-0 bg-[rgba(10,10,15,.4)]" />
        <div className="relative w-[560px] bg-white rounded-[16px] shadow-[0_12px_32px_rgba(10,10,15,.16)] flex flex-col z-10 max-h-[90vh]">
          {/* Scrollable content */}
          <div className="overflow-y-auto px-[24px] pt-[24px] flex flex-col gap-[20px]">
            <div className="flex items-center gap-[12px]">
              <div className="flex-1">
                <div
                  id="ccm-title"
                  className="text-[18px] font-semibold text-[#0A0A0F] leading-[1.3]"
                >
                  Kontakt anlegen
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-[44px] h-[44px] flex items-center justify-center shrink-0"
                aria-label="Schließen"
              >
                <span className="w-[36px] h-[36px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors">
                  <X className="w-5 h-5 text-[#6B7280]" />
                </span>
              </button>
            </div>

            {renderForm(false)}
          </div>

          {/* Footer — always visible */}
          <div className="flex justify-end gap-[8px] px-[24px] py-[16px] border-t border-[#E5E7EB] mt-[20px]">
            <Button variant="secondary" onClick={onClose}>
              Abbrechen
            </Button>
            <Button onClick={handleSubmit}>
              <Plus className="w-4 h-4 mr-1.5" />
              Kontakt anlegen
            </Button>
          </div>
        </div>
      </dialog>

      {/* Mobile Bottom Sheet */}
      <dialog
        ref={mobileDialogRef}
        className="md:hidden fixed inset-0 z-50"
        aria-modal="true"
        aria-labelledby="ccm-title-mobile"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="fixed inset-0 bg-[rgba(10,10,15,.4)]" />
        <div className="absolute left-0 right-0 bottom-0 top-[32px] bg-white rounded-[20px_20px_0_0] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col overflow-hidden">
          <div className="flex justify-center pt-[8px]">
            <span className="w-[36px] h-[4px] rounded-[2px] bg-[#D1D5DB]" />
          </div>
          <div className="flex items-center gap-[12px] px-[20px] py-[12px_8px]">
            <div className="flex-1">
              <div
                id="ccm-title-mobile"
                className="text-[18px] font-semibold text-[#0A0A0F] leading-[1.3]"
              >
                Kontakt anlegen
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-[44px] h-[44px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors shrink-0"
              aria-label="Schließen"
            >
              <X className="w-5 h-5 text-[#6B7280]" />
            </button>
          </div>

          <div className="flex-1 overflow-auto px-[20px] pb-[12px] flex flex-col gap-[16px]">
            {renderForm(true)}
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[8px] px-[20px] pt-[12px] pb-[132px] border-t border-[#E5E7EB]">
            <Button variant="secondary" onClick={onClose} fullWidth>
              Abbrechen
            </Button>
            <Button onClick={handleSubmit} fullWidth>
              <Plus className="w-4 h-4 mr-1.5" />
              Anlegen
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
