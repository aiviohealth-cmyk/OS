"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/molecules/Modal";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import {
  type User,
  type UpdateUserStaffInput,
  updateUserStaff,
  updateUserRoles,
} from "@/lib/api/users";

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUpdated: (user: User) => void;
}

type Tab = "personal" | "work" | "qualifications";

const TABS = [
  { id: "personal", label: "Persönlich" },
  { id: "work", label: "Arbeit" },
  { id: "qualifications", label: "Qualifikationen" },
] as const;

const SALUTATIONS = ["Herr", "Frau", "Divers", "Keine Angabe"];
const VACCINATION_STATUS = [
  "Vollständig geimpft",
  "Teilweise geimpft",
  "Nicht geimpft",
  "Medizinische Ausnahme",
];

export function EditUserModal({ isOpen, onClose, user, onUpdated }: EditUserModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>("personal");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<string>("");
  const [primaryQualification, setPrimaryQualification] = useState<string>("");
  const [driverLicenseClass, setDriverLicenseClass] = useState<string>("");
  const [homeLatitude, setHomeLatitude] = useState<string>("");
  const [homeLongitude, setHomeLongitude] = useState<string>("");
  const [languages, setLanguages] = useState<string>("");
  const [vaccinationStatus, setVaccinationStatus] = useState<string>("");

  useEffect(() => {
    if (isOpen && user) {
      loadUserData();
    }
  }, [isOpen, user]);

  const loadUserData = () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    setRole(user.role || "");
    setPrimaryQualification(user.primaryQualification || "");
    setDriverLicenseClass(user.driverLicenseClass || "");
    setHomeLatitude(user.homeLatitude?.toString() || "");
    setHomeLongitude(user.homeLongitude?.toString() || "");
    setLanguages(user.languages?.join(", ") || "");
    setVaccinationStatus(user.vaccinationStatus || "");
    setIsLoading(false);
  };

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setError(null);
    try {
      const staffData: UpdateUserStaffInput = {
        primaryQualification: primaryQualification || undefined,
        driverLicenseClass: driverLicenseClass || undefined,
        homeLatitude: homeLatitude ? Number.parseFloat(homeLatitude) : null,
        homeLongitude: homeLongitude ? Number.parseFloat(homeLongitude) : null,
        languages: languages
          ? languages
              .split(",")
              .map((l) => l.trim())
              .filter(Boolean)
          : [],
        vaccinationStatus: vaccinationStatus || undefined,
      };
      await updateUserStaff(user.id, staffData);
      if (role && role !== user.role) {
        await updateUserRoles(user.id, role);
      }
      const updatedUser: User = {
        ...user,
        role,
        primaryQualification,
        driverLicenseClass,
        homeLatitude: homeLatitude ? Number.parseFloat(homeLatitude) : null,
        homeLongitude: homeLongitude ? Number.parseFloat(homeLongitude) : null,
        languages: languages
          ? languages
              .split(",")
              .map((l) => l.trim())
              .filter(Boolean)
          : [],
        vaccinationStatus,
      };
      onUpdated(updatedUser);
      onClose();
    } catch (err) {
      setError("Fehler beim Speichern");
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const updateField = (field: string, value: string) => {
    switch (field) {
      case "role":
        setRole(value);
        break;
      case "primaryQualification":
        setPrimaryQualification(value);
        break;
      case "driverLicenseClass":
        setDriverLicenseClass(value);
        break;
      case "homeLatitude":
        setHomeLatitude(value);
        break;
      case "homeLongitude":
        setHomeLongitude(value);
        break;
      case "languages":
        setLanguages(value);
        break;
      case "vaccinationStatus":
        setVaccinationStatus(value);
        break;
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "personal":
        return (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="anrede"
                className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
              >
                Anrede
              </label>
              <select
                id="anrede"
                value=""
                className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                {SALUTATIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="vorname"
                  className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
                >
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
                <label
                  htmlFor="nachname"
                  className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
                >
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
              <label
                htmlFor="email"
                className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
              >
                E-Mail
              </label>
              <Input
                id="email"
                value={user?.email || ""}
                readOnly
                className="bg-slate-100 dark:bg-slate-800"
              />
            </div>
          </div>
        );

      case "work":
        return (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="role"
                className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
              >
                Rolle
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => updateField("role", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                <option value="admin">GF</option>
                <option value="coordinator">PDL</option>
                <option value="caregiver">Pflegefachkraft</option>
                <option value="pflegehilfe">Pflegehilfskraft</option>
                <option value="billing">Verwaltung</option>
                <option value="readonly">Nur lesen</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="driverLicenseClass"
                className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
              >
                Führerscheinklasse
              </label>
              <select
                id="driverLicenseClass"
                value={driverLicenseClass}
                onChange={(e) => updateField("driverLicenseClass", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Kein Führerschein</option>
                <option value="b">Klasse B</option>
                <option value="be">Klasse BE</option>
                <option value="c1">Klasse C1</option>
                <option value="c1e">Klasse C1E</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="homeLatitude"
                  className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
                >
                  Wohnort-Koordinaten (Latitude)
                </label>
                <Input
                  id="homeLatitude"
                  type="number"
                  step="0.000001"
                  value={homeLatitude}
                  onChange={(e) => updateField("homeLatitude", e.target.value)}
                  placeholder="52.5200"
                />
              </div>
              <div>
                <label
                  htmlFor="homeLongitude"
                  className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
                >
                  Wohnort-Koordinaten (Longitude)
                </label>
                <Input
                  id="homeLongitude"
                  type="number"
                  step="0.000001"
                  value={homeLongitude}
                  onChange={(e) => updateField("homeLongitude", e.target.value)}
                  placeholder="13.4050"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="languages"
                className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
              >
                Sprachen (durch Komma getrennt)
              </label>
              <Input
                id="languages"
                value={languages}
                onChange={(e) => updateField("languages", e.target.value)}
                placeholder="Deutsch, Englisch, Französisch"
              />
            </div>
          </div>
        );

      case "qualifications":
        return (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="primaryQualification"
                className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
              >
                Hauptqualifikation
              </label>
              <select
                id="primaryQualification"
                value={primaryQualification}
                onChange={(e) => updateField("primaryQualification", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                <option value="pflegefachkraft">Pflegefachkraft</option>
                <option value="pflegehilfskraft">Pflegehilfskraft</option>
                <option value="pflegeassistent">Pflegeassistent</option>
                <option value="auszubildende">Auszubildende</option>
                <option value="honorarkraft">Honorarkraft</option>
                <option value="sonstige">Sonstige</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="vaccinationStatus"
                className="block text-body font-medium text-slate-900 dark:text-slate-50 mb-2"
              >
                Impfnachweis
              </label>
              <select
                id="vaccinationStatus"
                value={vaccinationStatus}
                onChange={(e) => updateField("vaccinationStatus", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                {VACCINATION_STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Stammdaten bearbeiten: ${user?.firstName} ${user?.lastName}`}
    >
      <div className="space-y-4">
        {error && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="p-8 text-center">
            <p className="text-slate-500 dark:text-slate-400">Wird geladen...</p>
          </div>
        ) : (
          <>
            <div className="border-b border-slate-200 dark:border-slate-700">
              <nav className="-mb-px flex gap-2 overflow-x-auto" role="tablist">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id as Tab)}
                    className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-t ${
                      activeTab === tab.id
                        ? "bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300 border-b-2 border-primary-500"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="min-h-[300px]">{renderTabContent()}</div>

            <div className="flex gap-2 pt-4 border-t border-slate-200 dark:border-slate-700">
              <Button type="button" variant="ghost" onClick={onClose}>
                Abbrechen
              </Button>
              <Button type="button" variant="primary" onClick={handleSave} isLoading={isSaving}>
                Speichern
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
