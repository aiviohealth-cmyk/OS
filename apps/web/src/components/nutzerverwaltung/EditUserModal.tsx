"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { AddressAutocomplete } from "@/components/molecules/AddressAutocomplete";
import { Modal } from "@/components/molecules/Modal";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { getTenants } from "@/lib/api/tenants";
import {
  type UpdateUserStaffInput,
  type User,
  updateUserRoles,
  updateUserScope,
  updateUserStaff,
} from "@/lib/api/users";
import { useEffect, useState } from "react";

export const LANGUAGES = [
  { value: "de", label: "Deutsch" },
  { value: "tr", label: "Türkisch" },
  { value: "ru", label: "Russisch" },
  { value: "ar", label: "Arabisch" },
  { value: "pl", label: "Polnisch" },
  { value: "en", label: "Englisch" },
  { value: "ro", label: "Rumänisch" },
  { value: "uk", label: "Ukrainisch" },
  { value: "sr", label: "Serbisch/Kroatisch" },
  { value: "vi", label: "Vietnamesisch" },
  { value: "fa", label: "Persisch/Farsi" },
  { value: "sq", label: "Albanisch" },
  { value: "pt", label: "Portugiesisch" },
  { value: "es", label: "Spanisch" },
  { value: "el", label: "Griechisch" },
  { value: "it", label: "Italienisch" },
] as const;

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUpdated: (user: User) => void;
  isAdmin?: boolean;
}

type Tab = "personal" | "employment" | "qualifications" | "payroll";

const TABS: { id: Tab; label: string }[] = [
  { id: "personal", label: "Persönlich" },
  { id: "employment", label: "Beschäftigung" },
  { id: "qualifications", label: "Qualifikationen" },
  { id: "payroll", label: "Lohnbuchhaltung" },
];

const SELECT_CLASS =
  "w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500";
const LABEL_CLASS = "block text-sm font-medium text-slate-900 dark:text-slate-50 mb-1";

export function EditUserModal({
  isOpen,
  onClose,
  user,
  onUpdated,
  isAdmin = false,
}: EditUserModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>("personal");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Personal
  const [role, setRole] = useState("");
  const [salutation, setSalutation] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [mobilePhone, setMobilePhone] = useState("");
  const [ecName, setEcName] = useState("");
  const [ecRelationship, setEcRelationship] = useState("");
  const [ecPhone, setEcPhone] = useState("");

  // Address
  const [street, setStreet] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");

  // Employment
  const [employmentType, setEmploymentType] = useState("");
  const [weeklyHours, setWeeklyHours] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [staffStatus, setStaffStatus] = useState("");
  const [scopeLevel, setScopeLevel] = useState<"tenant" | "sub_tenant">("tenant");
  const [subTenantId, setSubTenantId] = useState("");
  const [subTenants, setSubTenants] = useState<{ id: string; name: string }[]>([]);
  const [tenants, setTenants] = useState<{ id: string; name: string }[]>([]);

  // Qualifications
  const [primaryQualification, setPrimaryQualification] = useState("");
  const [driverLicenseClass, setDriverLicenseClass] = useState("");
  const [homeLatitude, setHomeLatitude] = useState<number | null>(null);
  const [homeLongitude, setHomeLongitude] = useState<number | null>(null);
  const [languages, setLanguages] = useState<string[]>([]);

  // Payroll
  const [taxId, setTaxId] = useState("");
  const [socialSecurityNumber, setSocialSecurityNumber] = useState("");
  const [taxClass, setTaxClass] = useState("");
  const [religiousAffiliation, setReligiousAffiliation] = useState("");
  const [healthInsurance, setHealthInsurance] = useState("");
  const [iban, setIban] = useState("");
  const [bic, setBic] = useState("");
  const [grossSalaryEuros, setGrossSalaryEuros] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [costCenter, setCostCenter] = useState("");

  useEffect(() => {
    if (isOpen && user) {
      setActiveTab("personal");
      setError(null);
      setSuccessMsg(null);
      // Personal
      setRole(user.role || "");
      setSalutation(user.salutation || "");
      setDateOfBirth(user.dateOfBirth || "");
      setGender(user.gender || "");
      setPhone(user.phone || "");
      setMobilePhone(user.mobilePhone || "");
      setEcName(user.emergencyContact?.name || "");
      setEcRelationship(user.emergencyContact?.relationship || "");
      setEcPhone(user.emergencyContact?.phone || "");
      // Address
      setStreet(user.street || "");
      setHouseNumber(user.houseNumber || "");
      setPostalCode(user.postalCode || "");
      setCity(user.city || "");
      // Employment
      setEmploymentType(user.employmentType || "");
      setWeeklyHours(user.weeklyHours != null ? String(user.weeklyHours) : "");
      setStartDate(user.startDate || "");
      setEndDate(user.endDate || "");
      setStaffStatus(user.status || "");
      // Qualifications
      setPrimaryQualification(user.primaryQualification || "");
      setDriverLicenseClass(user.driverLicenseClass || "");
      setHomeLatitude(user.homeLatitude ?? null);
      setHomeLongitude(user.homeLongitude ?? null);
      setLanguages(user.languages ?? []);
      // Payroll
      setTaxId(user.taxId || "");
      setSocialSecurityNumber(user.socialSecurityNumber || "");
      setTaxClass(user.taxClass || "");
      setReligiousAffiliation(user.religiousAffiliation || "");
      setHealthInsurance(user.healthInsurance || "");
      setIban(user.iban || "");
      setBic(user.bic || "");
      setGrossSalaryEuros(user.grossSalaryCents != null ? String(user.grossSalaryCents / 100) : "");
      setHourlyRate(user.hourlyRate != null ? String(user.hourlyRate) : "");
      setCostCenter(user.costCenter || "");
      // Scope
      setScopeLevel(user.scopeLevel === "sub_tenant" ? "sub_tenant" : "tenant");
      setSubTenantId(user.subTenantIds?.[0] || "");
    }
  }, [isOpen, user]);

  useEffect(() => {
    getSubTenants()
      .then(setSubTenants)
      .catch(() => {});
    getTenants()
      .then(setTenants)
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setError(null);
    try {
      const staffData: UpdateUserStaffInput = {
        salutation: (salutation || null) as UpdateUserStaffInput["salutation"],
        dateOfBirth: dateOfBirth || null,
        gender: (gender || null) as UpdateUserStaffInput["gender"],
        phone: phone || null,
        mobilePhone: mobilePhone || null,
        emergencyContact:
          ecName || ecRelationship || ecPhone
            ? {
                name: ecName || undefined,
                relationship: ecRelationship || undefined,
                phone: ecPhone || undefined,
              }
            : null,
        street: street || null,
        houseNumber: houseNumber || null,
        postalCode: postalCode || null,
        city: city || null,
        employmentType: (employmentType || undefined) as UpdateUserStaffInput["employmentType"],
        weeklyHours: weeklyHours ? Number.parseFloat(weeklyHours) : null,
        startDate: startDate || null,
        endDate: endDate || null,
        status: (staffStatus || undefined) as UpdateUserStaffInput["status"],
        primaryQualification: primaryQualification || undefined,
        driverLicenseClass: driverLicenseClass || undefined,
        homeLatitude: homeLatitude,
        homeLongitude: homeLongitude,
        languages: languages,
        taxId: taxId || null,
        socialSecurityNumber: socialSecurityNumber || null,
        taxClass: (taxClass || null) as UpdateUserStaffInput["taxClass"],
        religiousAffiliation: religiousAffiliation || null,
        healthInsurance: healthInsurance || null,
        iban: iban || null,
        bic: bic || null,
        grossSalaryCents: grossSalaryEuros
          ? Math.round(Number.parseFloat(grossSalaryEuros) * 100)
          : null,
        hourlyRate: hourlyRate ? Number.parseFloat(hourlyRate) : null,
        costCenter: costCenter || null,
      };

      await updateUserStaff(user.id, staffData);
      if (role && role !== user.role) {
        await updateUserRoles(user.id, role);
      }
      const newSubTenantIds = scopeLevel === "sub_tenant" && subTenantId ? [subTenantId] : [];
      const prevScopeLevel = user.scopeLevel === "sub_tenant" ? "sub_tenant" : "tenant";
      const prevSubTenantIds = user.subTenantIds ?? [];
      if (
        scopeLevel !== prevScopeLevel ||
        JSON.stringify(newSubTenantIds) !== JSON.stringify(prevSubTenantIds)
      ) {
        await updateUserScope(user.id, scopeLevel, newSubTenantIds);
      }

      const updatedUser: User = {
        ...user,
        role,
        salutation: staffData.salutation ?? user.salutation,
        dateOfBirth: staffData.dateOfBirth ?? user.dateOfBirth,
        gender: staffData.gender ?? user.gender,
        phone: staffData.phone ?? user.phone,
        mobilePhone: staffData.mobilePhone ?? user.mobilePhone,
        emergencyContact: staffData.emergencyContact ?? user.emergencyContact,
        street: staffData.street ?? user.street,
        houseNumber: staffData.houseNumber ?? user.houseNumber,
        postalCode: staffData.postalCode ?? user.postalCode,
        city: staffData.city ?? user.city,
        employmentType: staffData.employmentType ?? user.employmentType,
        weeklyHours: staffData.weeklyHours ?? user.weeklyHours,
        startDate: staffData.startDate ?? user.startDate,
        endDate: staffData.endDate ?? user.endDate,
        status: staffData.status ?? user.status,
        primaryQualification: staffData.primaryQualification ?? user.primaryQualification,
        driverLicenseClass: staffData.driverLicenseClass ?? user.driverLicenseClass,
        homeLatitude: homeLatitude,
        homeLongitude: homeLongitude,
        languages: languages,
        taxId: staffData.taxId ?? user.taxId,
        socialSecurityNumber: staffData.socialSecurityNumber ?? user.socialSecurityNumber,
        taxClass: staffData.taxClass ?? user.taxClass,
        religiousAffiliation: staffData.religiousAffiliation ?? user.religiousAffiliation,
        healthInsurance: staffData.healthInsurance ?? user.healthInsurance,
        iban: staffData.iban ?? user.iban,
        bic: staffData.bic ?? user.bic,
        grossSalaryCents: staffData.grossSalaryCents ?? user.grossSalaryCents,
        hourlyRate: staffData.hourlyRate ?? user.hourlyRate,
        costCenter: staffData.costCenter ?? user.costCenter,
        scopeLevel: scopeLevel,
        subTenantIds: scopeLevel === "sub_tenant" && subTenantId ? [subTenantId] : [],
      };
      onUpdated(updatedUser);
      setSuccessMsg("Mitarbeiter erfolgreich gespeichert");
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1500);
    } catch (err) {
      setError("Fehler beim Speichern. Bitte erneut versuchen.");
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const visibleTabs = isAdmin ? TABS : TABS.filter((t) => t.id !== "payroll");

  const renderTabContent = () => {
    switch (activeTab) {
      case "personal":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="vorname" className={LABEL_CLASS}>
                  Vorname
                </label>
                <Input
                  id="vorname"
                  value={user?.firstName || ""}
                  readOnly
                  className="bg-slate-100 dark:bg-slate-800"
                />
              </div>
              <div>
                <label htmlFor="nachname" className={LABEL_CLASS}>
                  Nachname
                </label>
                <Input
                  id="nachname"
                  value={user?.lastName || ""}
                  readOnly
                  className="bg-slate-100 dark:bg-slate-800"
                />
              </div>
            </div>
            <div>
              <label htmlFor="email" className={LABEL_CLASS}>
                E-Mail
              </label>
              <Input
                id="email"
                value={user?.email || ""}
                readOnly
                className="bg-slate-100 dark:bg-slate-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="salutation" className={LABEL_CLASS}>
                  Anrede
                </label>
                <select
                  id="salutation"
                  value={salutation}
                  onChange={(e) => setSalutation(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Bitte wählen</option>
                  <option value="herr">Herr</option>
                  <option value="frau">Frau</option>
                  <option value="divers">Divers</option>
                  <option value="keine_angabe">Keine Angabe</option>
                </select>
              </div>
              <div>
                <label htmlFor="gender" className={LABEL_CLASS}>
                  Geschlecht
                </label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Bitte wählen</option>
                  <option value="male">Männlich</option>
                  <option value="female">Weiblich</option>
                  <option value="other">Divers</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="dateOfBirth" className={LABEL_CLASS}>
                Geburtsdatum
              </label>
              <Input
                id="dateOfBirth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="phone" className={LABEL_CLASS}>
                  Telefon
                </label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+49 30 12345678"
                />
              </div>
              <div>
                <label htmlFor="mobilePhone" className={LABEL_CLASS}>
                  Mobiltelefon
                </label>
                <Input
                  id="mobilePhone"
                  type="tel"
                  value={mobilePhone}
                  onChange={(e) => setMobilePhone(e.target.value)}
                  placeholder="+49 151 12345678"
                />
              </div>
            </div>
            <fieldset className="border border-slate-200 dark:border-slate-700 rounded-md p-3">
              <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 px-1">
                Adresse
              </legend>
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label htmlFor="street" className={LABEL_CLASS}>
                      Straße
                    </label>
                    <AddressAutocomplete
                      inputId="street"
                      value={street}
                      onChange={setStreet}
                      onSelect={(addr) => {
                        setStreet(addr.street);
                        setHouseNumber(addr.houseNumber);
                        setPostalCode(addr.postalCode);
                        setCity(addr.city);
                        if (addr.lat != null) setHomeLatitude(addr.lat);
                        if (addr.lon != null) setHomeLongitude(addr.lon);
                      }}
                      placeholder="Musterstraße"
                      inputClass="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="houseNumber" className={LABEL_CLASS}>
                      Hausnr.
                    </label>
                    <Input
                      id="houseNumber"
                      value={houseNumber}
                      onChange={(e) => setHouseNumber(e.target.value)}
                      placeholder="12a"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="postalCode" className={LABEL_CLASS}>
                      PLZ
                    </label>
                    <Input
                      id="postalCode"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="12345"
                      maxLength={10}
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="city" className={LABEL_CLASS}>
                      Stadt
                    </label>
                    <Input
                      id="city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Berlin"
                    />
                  </div>
                </div>
              </div>
            </fieldset>
            <fieldset className="border border-slate-200 dark:border-slate-700 rounded-md p-3">
              <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 px-1">
                Notfallkontakt
              </legend>
              <div className="space-y-3">
                <div>
                  <label htmlFor="ecName" className={LABEL_CLASS}>
                    Name
                  </label>
                  <Input
                    id="ecName"
                    value={ecName}
                    onChange={(e) => setEcName(e.target.value)}
                    placeholder="Max Mustermann"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ecRelationship" className={LABEL_CLASS}>
                      Beziehung
                    </label>
                    <Input
                      id="ecRelationship"
                      value={ecRelationship}
                      onChange={(e) => setEcRelationship(e.target.value)}
                      placeholder="Ehepartner"
                    />
                  </div>
                  <div>
                    <label htmlFor="ecPhone" className={LABEL_CLASS}>
                      Telefon
                    </label>
                    <Input
                      id="ecPhone"
                      type="tel"
                      value={ecPhone}
                      onChange={(e) => setEcPhone(e.target.value)}
                      placeholder="+49 30 12345678"
                    />
                  </div>
                </div>
              </div>
            </fieldset>
          </div>
        );

      case "employment":
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="role" className={LABEL_CLASS}>
                Systemrolle
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Bitte wählen</option>
                <option value="admin">GF (Admin)</option>
                <option value="coordinator">PDL (Koordinator)</option>
                <option value="caregiver">Pflegefachkraft</option>
                <option value="pflegehilfe">Pflegehilfskraft</option>
                <option value="billing">Verwaltung</option>
                <option value="readonly">Nur lesen</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="employmentType" className={LABEL_CLASS}>
                  Beschäftigungsart
                </label>
                <select
                  id="employmentType"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Bitte wählen</option>
                  <option value="vollzeit">Vollzeit</option>
                  <option value="teilzeit">Teilzeit</option>
                  <option value="minijob">Minijob</option>
                  <option value="freelance">Freelance / Honorar</option>
                </select>
              </div>
              <div>
                <label htmlFor="staffStatus" className={LABEL_CLASS}>
                  Status
                </label>
                <select
                  id="staffStatus"
                  value={staffStatus}
                  onChange={(e) => setStaffStatus(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Bitte wählen</option>
                  <option value="active">Aktiv</option>
                  <option value="inactive">Inaktiv</option>
                  <option value="on_leave">Beurlaubt</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="weeklyHours" className={LABEL_CLASS}>
                Wochenstunden
              </label>
              <Input
                id="weeklyHours"
                type="number"
                min="0"
                max="40"
                step="0.5"
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
                placeholder="20.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="startDate" className={LABEL_CLASS}>
                  Eintrittsdatum
                </label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="endDate" className={LABEL_CLASS}>
                  Austrittsdatum
                </label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label htmlFor="scopeSelection" className={LABEL_CLASS}>
                Mandant-Zuweisung
              </label>
              <select
                id="scopeSelection"
                value={
                  scopeLevel === "sub_tenant" && subTenantId
                    ? `sub_tenant:${subTenantId}`
                    : "tenant"
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "tenant") {
                    setScopeLevel("tenant");
                    setSubTenantId("");
                  } else if (val.startsWith("sub_tenant:")) {
                    setScopeLevel("sub_tenant");
                    setSubTenantId(val.replace("sub_tenant:", ""));
                  }
                }}
                className={SELECT_CLASS}
              >
                <option value="tenant">{tenants[0]?.name ?? "Mandant"} (alle Standorte)</option>
                {subTenants.map((st) => (
                  <option key={st.id} value={`sub_tenant:${st.id}`}>
                    └ {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        );

      case "qualifications":
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="primaryQualification" className={LABEL_CLASS}>
                Hauptqualifikation
              </label>
              <select
                id="primaryQualification"
                value={primaryQualification}
                onChange={(e) => setPrimaryQualification(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Bitte wählen</option>
                <option value="pflegefachkraft">Pflegefachkraft</option>
                <option value="pflegehilfskraft">Pflegehilfskraft</option>
                <option value="pflegeassistent">Pflegeassistent</option>
                <option value="auszubildende">Auszubildende/r</option>
                <option value="honorarkraft">Honorarkraft</option>
                <option value="sonstige">Sonstige</option>
              </select>
            </div>
            <div>
              <label htmlFor="driverLicenseClass" className={LABEL_CLASS}>
                Führerscheinklasse
              </label>
              <select
                id="driverLicenseClass"
                value={driverLicenseClass}
                onChange={(e) => setDriverLicenseClass(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Kein Führerschein</option>
                <option value="b">Klasse B</option>
                <option value="be">Klasse BE</option>
                <option value="c1">Klasse C1</option>
                <option value="c1e">Klasse C1E</option>
              </select>
            </div>
            <div>
              <label htmlFor="languages" className={LABEL_CLASS}>
                Sprachen
              </label>
              <select
                id="languages"
                multiple
                size={6}
                value={languages}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions).map((o) => o.value);
                  setLanguages(selected);
                }}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
              {languages.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {languages.map((v) => {
                    const label = LANGUAGES.find((l) => l.value === v)?.label ?? v;
                    return (
                      <span
                        key={v}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200"
                      >
                        {label}
                        <button
                          type="button"
                          onClick={() => setLanguages(languages.filter((l) => l !== v))}
                          className="hover:text-primary-600 dark:hover:text-primary-400"
                          aria-label={`${label} entfernen`}
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Strg/Cmd + Klick für Mehrfachauswahl
              </p>
            </div>
          </div>
        );

      case "payroll":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="taxId" className={LABEL_CLASS}>
                  Steuer-ID
                </label>
                <Input
                  id="taxId"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="12 345 678 901"
                />
              </div>
              <div>
                <label htmlFor="socialSecurityNumber" className={LABEL_CLASS}>
                  Sozialversicherungsnummer
                </label>
                <Input
                  id="socialSecurityNumber"
                  value={socialSecurityNumber}
                  onChange={(e) => setSocialSecurityNumber(e.target.value)}
                  placeholder="65 130284 B 001"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="taxClass" className={LABEL_CLASS}>
                  Steuerklasse
                </label>
                <select
                  id="taxClass"
                  value={taxClass}
                  onChange={(e) => setTaxClass(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Bitte wählen</option>
                  {["1", "2", "3", "4", "5", "6"].map((c) => (
                    <option key={c} value={c}>
                      Klasse {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="religiousAffiliation" className={LABEL_CLASS}>
                  Religionszugehörigkeit
                </label>
                <select
                  id="religiousAffiliation"
                  value={religiousAffiliation}
                  onChange={(e) => setReligiousAffiliation(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Bitte wählen</option>
                  <option value="none">Keine</option>
                  <option value="roman_catholic">Römisch-Katholisch</option>
                  <option value="protestant">Evangelisch</option>
                  <option value="jewish">Jüdisch</option>
                  <option value="islamic">Islamisch</option>
                  <option value="free_church">Freikirchlich</option>
                  <option value="other">Sonstige</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="healthInsurance" className={LABEL_CLASS}>
                Krankenkasse
              </label>
              <Input
                id="healthInsurance"
                value={healthInsurance}
                onChange={(e) => setHealthInsurance(e.target.value)}
                placeholder="AOK Berlin"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="iban" className={LABEL_CLASS}>
                  IBAN
                </label>
                <Input
                  id="iban"
                  value={iban}
                  onChange={(e) => setIban(e.target.value.toUpperCase())}
                  placeholder="DE89 3704 0044 0532 0130 00"
                  maxLength={34}
                />
              </div>
              <div>
                <label htmlFor="bic" className={LABEL_CLASS}>
                  BIC
                </label>
                <Input
                  id="bic"
                  value={bic}
                  onChange={(e) => setBic(e.target.value.toUpperCase())}
                  placeholder="COBADEFFXXX"
                  maxLength={11}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="grossSalary" className={LABEL_CLASS}>
                  Bruttogehalt (€/Monat)
                </label>
                <Input
                  id="grossSalary"
                  type="number"
                  min="0"
                  step="0.01"
                  value={grossSalaryEuros}
                  onChange={(e) => setGrossSalaryEuros(e.target.value)}
                  placeholder="2500.00"
                />
              </div>
              <div>
                <label htmlFor="hourlyRate" className={LABEL_CLASS}>
                  Stundensatz (€/h)
                </label>
                <Input
                  id="hourlyRate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  placeholder="45.50"
                />
              </div>
            </div>
            <div>
              <label htmlFor="costCenter" className={LABEL_CLASS}>
                Kostenstelle
              </label>
              <Input
                id="costCenter"
                value={costCenter}
                onChange={(e) => setCostCenter(e.target.value)}
                placeholder="KST-001"
              />
            </div>
          </div>
        );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Stammdaten: ${user?.firstName} ${user?.lastName}`}
      size="xl"
    >
      <div className="space-y-4">
        {error && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
          </div>
        )}
        {successMsg && (
          <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-3">
            <p className="text-green-800 dark:text-green-200 text-sm">{successMsg}</p>
          </div>
        )}

        <div className="border-b border-slate-200 dark:border-slate-700">
          <nav className="-mb-px flex gap-0.5" role="tablist">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap px-2.5 py-1.5 text-xs font-medium rounded-t transition-colors ${
                  activeTab === tab.id
                    ? "bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300 border-b-2 border-primary-500"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="min-h-[320px]">{renderTabContent()}</div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-700">
          <Button type="button" variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="button" variant="primary" onClick={handleSave} isLoading={isSaving}>
            Speichern
          </Button>
        </div>
      </div>
    </Modal>
  );
}
