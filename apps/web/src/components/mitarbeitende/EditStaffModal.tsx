"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/molecules/Modal";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import {
  SalutationGenderWidget,
  type SalutationValue,
  type GenderValue,
} from "@/components/ui/SalutationGenderWidget";
import { CatalogQualificationsTab } from "@/components/mitarbeitende/CatalogQualificationsTab";
import { StaffDocumentsTab } from "@/components/mitarbeitende/StaffDocumentsTab";
import {
  type Qualification,
  type StaffMember,
  type StaffUpdateInput,
  createStaffQualification,
  deleteStaffQualification,
  getStaffMember,
  getStaffQualifications,
  updateStaff,
  uploadCertificateFile,
} from "@/lib/api/staff";
import {
  type QualifikationskatalogItem,
  getQualifikationskatalog,
} from "@/lib/api/qualifikationskatalog";
import { useEffect, useState } from "react";

interface EditStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  staffId: string;
}

type Tab = "personal" | "work" | "salary" | "qualifications" | "dokumente";

const TABS = [
  { id: "personal", label: "Persönlich" },
  { id: "work", label: "Arbeit" },
  { id: "salary", label: "Lohn" },
  { id: "qualifications", label: "Qualifikationen" },
  { id: "dokumente", label: "Dokumente" },
] as const;

const SALUTATIONS = ["Herr", "Frau", "Divers", "Keine Angabe"];
const CONTRACT_TYPES = ["Vollzeit", "Teilzeit", "Minijob", "Freelance"];
const STATUS_OPTIONS = ["Aktiv", "Inaktiv", "Im Urlaub"];
const TAX_CLASSES = [1, 2, 3, 4, 5, 6];
const RELIGIONS = [
  "Keine",
  "Röm.-kath.",
  "Evangelisch",
  "Jüdisch",
  "Islamisch",
  "Freikirche",
  "Sonstige",
];

export function EditStaffModal({ isOpen, onClose, staffId }: EditStaffModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>("personal");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [staff, setStaff] = useState<StaffMember | null>(null);
  const [qualifications, setQualifications] = useState<Qualification[]>([]);
  const [newQual, setNewQual] = useState({
    name: "",
    category: "",
    expiryDate: "",
    notes: "",
  });
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [formData, setFormData] = useState<StaffUpdateInput>({});
  const [gender, setGenderState] = useState<GenderValue>("");
  const [qualifikationskatalog, setQualifikationskatalog] = useState<QualifikationskatalogItem[]>(
    []
  );

  useEffect(() => {
    if (isOpen && staffId) {
      loadStaffData();
    }
  }, [isOpen, staffId]);

  const setGender = (value: GenderValue) => {
    setGenderState(value);
    setFormData((prev) => ({ ...prev, gender: value || undefined }));
  };

  const loadStaffData = async () => {
    if (!staffId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getStaffMember(staffId);
      const staffGender = (data as any).gender || "";
      setStaff(data);
      setFormData({
        dateOfBirth: data.dateOfBirth || undefined,
        phone: data.phone || undefined,
        street: data.street || undefined,
        houseNumber: data.houseNumber || undefined,
        postalCode: data.postalCode || undefined,
        city: data.city || undefined,
        salutation: data.salutation || undefined,
        gender: staffGender || undefined,
        mobilePhone: data.mobilePhone || undefined,
        emergencyContactName: data.emergencyContactName || undefined,
        emergencyContactRelationship: data.emergencyContactRelationship || undefined,
        emergencyContactPhone: data.emergencyContactPhone || undefined,
        contractType: data.contractType || undefined,
        weeklyHours: data.weeklyHours || undefined,
        entryDate: data.entryDate || undefined,
        exitDate: data.exitDate || undefined,
        status: data.status || undefined,
        primaryQualification: data.primaryQualification || undefined,
        driverLicenseClass: data.driverLicenseClass || undefined,
        taxId: data.taxId || undefined,
        socialSecurityNumber: data.socialSecurityNumber || undefined,
        taxClass: data.taxClass || undefined,
        religion: data.religion || undefined,
        healthInsuranceName: data.healthInsuranceName || undefined,
        iban: data.iban || undefined,
        bic: data.bic || undefined,
        grossSalary: data.grossSalary ? data.grossSalary / 100 : undefined,
      });
      setGenderState(staffGender);
      const quals = await getStaffQualifications(staffId);
      setQualifications(quals);
      const katalog = await getQualifikationskatalog();
      setQualifikationskatalog(katalog);
    } catch (err) {
      setError("Fehler beim Laden der Daten");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!staffId) return;
    setIsSaving(true);
    setError(null);
    try {
      await updateStaff(staffId, formData);
      onClose();
    } catch (err) {
      setError("Fehler beim Speichern");
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddQualification = async () => {
    if (!staffId || !newQual.name) return;
    try {
      let certificateStorageKey: string | null = null;

      if (certificateFile) {
        setIsUploading(true);
        setUploadError(null);
        try {
          const result = await uploadCertificateFile(staffId, certificateFile);
          certificateStorageKey = result.certificateStorageKey;
        } catch (uploadErr) {
          console.error("Certificate upload failed:", uploadErr);
          setUploadError("Zertifikat-Upload fehlgeschlagen. Bitte versuchen Sie es erneut.");
          setIsUploading(false);
          return;
        } finally {
          setIsUploading(false);
        }
      }

      const qual = await createStaffQualification(staffId, {
        name: newQual.name,
        category: newQual.category,
        expiryDate: newQual.expiryDate || null,
        certificateStorageKey: certificateStorageKey || undefined,
        notes: newQual.notes || undefined,
      });
      setQualifications((prev) => [...prev, qual]);
      setNewQual({ name: "", category: "", expiryDate: "", notes: "" });
      setCertificateFile(null);
      setUploadError(null);
    } catch (err) {
      setError("Fehler beim Hinzufügen der Qualifikation");
      console.error(err);
    }
  };

  const handleDeleteQualification = async (qualId: string) => {
    if (!staffId) return;
    try {
      await deleteStaffQualification(staffId, qualId);
      setQualifications((prev) => prev.filter((q) => q.id !== qualId));
    } catch (err) {
      setError("Fehler beim Löschen der Qualifikation");
      console.error(err);
    }
  };

  const isExpiringSoon = (expiryDate?: string | null) => {
    if (!expiryDate) return false;
    const now = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return daysUntilExpiry <= 30;
  };

  const updateField = <K extends keyof StaffUpdateInput>(field: K, value: StaffUpdateInput[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "personal":
        return (
          <div className="space-y-4">
            <SalutationGenderWidget
              salutation={(formData.salutation || "") as SalutationValue}
              gender={gender}
              onSalutationChange={(value) => updateField("salutation", value)}
              onGenderChange={setGender}
            />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  Vorname
                </label>
                <Input
                  value={staff?.firstName || ""}
                  readOnly
                  className="bg-gray-100 dark:bg-gray-800"
                />
              </div>
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  Nachname
                </label>
                <Input
                  value={staff?.lastName || ""}
                  readOnly
                  className="bg-gray-100 dark:bg-gray-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Geburtsdatum
              </label>
              <OraiDatePicker
                label="Geburtsdatum"
                value={formData.dateOfBirth ? new Date(formData.dateOfBirth) : null}
                onChange={(date) =>
                  updateField("dateOfBirth", date ? date.toISOString().split("T")[0] : "")
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  Straße
                </label>
                <Input
                  value={formData.street || ""}
                  onChange={(e) => updateField("street", e.target.value)}
                  placeholder="Musterstraße"
                />
              </div>
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  Hausnummer
                </label>
                <Input
                  value={formData.houseNumber || ""}
                  onChange={(e) => updateField("houseNumber", e.target.value)}
                  placeholder="12a"
                />
              </div>
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  PLZ
                </label>
                <Input
                  value={formData.postalCode || ""}
                  onChange={(e) => updateField("postalCode", e.target.value)}
                  placeholder="12345"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  Ort
                </label>
                <Input
                  value={formData.city || ""}
                  onChange={(e) => updateField("city", e.target.value)}
                  placeholder="Musterstadt"
                />
              </div>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Telefon
              </label>
              <Input
                value={formData.phone || ""}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+49 123 456789"
              />
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Mobil
              </label>
              <Input
                value={formData.mobilePhone || ""}
                onChange={(e) => updateField("mobilePhone", e.target.value)}
                placeholder="+49 123 456789"
              />
            </div>

            <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
              <h4 className="font-semibold text-gray-900 dark:text-gray-50 mb-3">Notfallkontakt</h4>
              <div className="space-y-3">
                <div>
                  <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                    Name
                  </label>
                  <Input
                    value={formData.emergencyContactName || ""}
                    onChange={(e) => updateField("emergencyContactName", e.target.value)}
                    placeholder="Max Mustermann"
                  />
                </div>
                <div>
                  <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                    Beziehung
                  </label>
                  <Input
                    value={formData.emergencyContactRelationship || ""}
                    onChange={(e) => updateField("emergencyContactRelationship", e.target.value)}
                    placeholder="Ehepartner, Elternteil, ..."
                  />
                </div>
                <div>
                  <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                    Telefon
                  </label>
                  <Input
                    value={formData.emergencyContactPhone || ""}
                    onChange={(e) => updateField("emergencyContactPhone", e.target.value)}
                    placeholder="+49 123 456789"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case "work":
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Vertragsart
              </label>
              <select
                value={formData.contractType || ""}
                onChange={(e) => updateField("contractType", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                {CONTRACT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Wochenstunden
              </label>
              <Input
                type="number"
                value={formData.weeklyHours || ""}
                onChange={(e) =>
                  updateField(
                    "weeklyHours",
                    e.target.value ? Number.parseFloat(e.target.value) : undefined
                  )
                }
                placeholder="40"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <OraiDatePicker
                  label="Eintrittsdatum"
                  value={formData.entryDate ? new Date(formData.entryDate) : null}
                  onChange={(date) => {
                    if (date) {
                      updateField("entryDate", date.toISOString().slice(0, 10));
                    } else {
                      updateField("entryDate", "");
                    }
                  }}
                />
              </div>
              <div>
                <OraiDatePicker
                  label="Auslaufdatum"
                  value={formData.exitDate ? new Date(formData.exitDate) : null}
                  onChange={(date) => {
                    if (date) {
                      updateField("exitDate", date.toISOString().slice(0, 10));
                    } else {
                      updateField("exitDate", "");
                    }
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Status
              </label>
              <select
                value={formData.status || ""}
                onChange={(e) => updateField("status", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Primärqualifikation
              </label>
              <select
                value={formData.primaryQualification || ""}
                onChange={(e) => updateField("primaryQualification", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Keine Angabe</option>
                {qualifikationskatalog
                  .filter((item) => item.code !== "KEINE")
                  .sort((a, b) => {
                    const ao = a.sortOrder ? Number.parseInt(a.sortOrder, 10) : 99;
                    const bo = b.sortOrder ? Number.parseInt(b.sortOrder, 10) : 99;
                    return ao - bo;
                  })
                  .map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.code} — {item.langform}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Führerscheinklasse
              </label>
              <select
                value={formData.driverLicenseClass || ""}
                onChange={(e) => updateField("driverLicenseClass", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Kein Führerschein</option>
                <option value="b">Klasse B</option>
                <option value="be">Klasse BE</option>
                <option value="c1">Klasse C1</option>
                <option value="c1e">Klasse C1E</option>
              </select>
            </div>
          </div>
        );

      case "salary":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  Steuer-ID
                </label>
                <Input
                  value={formData.taxId || ""}
                  onChange={(e) => updateField("taxId", e.target.value)}
                  placeholder="12 345 678 901"
                />
              </div>
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  Sozialversicherungsnr.
                </label>
                <Input
                  value={formData.socialSecurityNumber || ""}
                  onChange={(e) => updateField("socialSecurityNumber", e.target.value)}
                  placeholder="1234567890"
                />
              </div>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Steuerklasse
              </label>
              <select
                value={formData.taxClass?.toString() || ""}
                onChange={(e) =>
                  updateField(
                    "taxClass",
                    e.target.value ? Number.parseInt(e.target.value, 10) : undefined
                  )
                }
                className="w-full px-3 py-2 text-body rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                {TAX_CLASSES.map((tc) => (
                  <option key={tc} value={tc}>
                    {tc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Konfession
              </label>
              <select
                value={formData.religion || ""}
                onChange={(e) => updateField("religion", e.target.value)}
                className="w-full px-3 py-2 text-body rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Bitte wählen</option>
                {RELIGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Krankenkasse
              </label>
              <Input
                value={formData.healthInsuranceName || ""}
                onChange={(e) => updateField("healthInsuranceName", e.target.value)}
                placeholder="AOK Bayern"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  IBAN
                </label>
                <Input
                  value={formData.iban || ""}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase();
                    if ((value && !value.startsWith("DE")) || value.length > 22) {
                      return;
                    }
                    updateField("iban", value);
                  }}
                  placeholder="DE89 1234 5678 9012 3456 78"
                />
              </div>
              <div>
                <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                  BIC
                </label>
                <Input
                  value={formData.bic || ""}
                  onChange={(e) => updateField("bic", e.target.value.toUpperCase())}
                  placeholder="COBADEFFXXX"
                />
              </div>
            </div>

            <div>
              <label className="block text-body font-medium text-gray-900 dark:text-gray-50 mb-2">
                Bruttogehalt (EUR)
              </label>
              <Input
                type="number"
                value={formData.grossSalary || ""}
                onChange={(e) =>
                  updateField(
                    "grossSalary",
                    e.target.value ? Number.parseFloat(e.target.value) : undefined
                  )
                }
                placeholder="3500.00"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Intern in Cent umgerechnet
              </p>
            </div>
          </div>
        );

      case "qualifications":
        return <CatalogQualificationsTab staffId={staffId} />;

      case "dokumente":
        return <StaffDocumentsTab staffId={staffId} />;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Stammdaten bearbeiten" size="2xl">
      <div className="space-y-4">
        {error && (
          <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400">Wird geladen...</p>
          </div>
        ) : (
          <>
            <div className="border-b border-gray-200 dark:border-gray-700">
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
                        ? "text-primary-700 dark:text-primary-300 border-b-2 border-primary-500"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="min-h-[300px]">{renderTabContent()}</div>

            <div className="flex gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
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
