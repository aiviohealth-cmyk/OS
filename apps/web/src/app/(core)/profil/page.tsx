"use client";

import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect, useCallback } from "react";
import { apiClient } from "@/lib/api/client";
import { useToast } from "@/components/ui/Toaster";
import { RechteprofilBadge } from "@/components/ui/RechteprofilBadge";
import {
  Lock,
  User,
  Shield,
  Key,
  Phone,
  MapPin,
  Heart,
  UserCircle,
  Briefcase,
  FileText,
} from "lucide-react";
import type { ProfileStaff, ProfileQualification, StaffDocument } from "@/lib/api/profile-staff";
import {
  getProfileStaff,
  getProfileQualifications,
  getProfileDocumentsByStaff,
} from "@/lib/api/profile-staff";
import { KontaktdatenSection } from "./components/KontaktdatenSection";
import { PrivatadresseSection } from "./components/PrivatadresseSection";
import { NotfallkontaktSection } from "./components/NotfallkontaktSection";
import { PersoenlicheAngabenSection } from "./components/PersoenlicheAngabenSection";
import { LohndatenSection } from "./components/LohndatenSection";
import { BeschaeftigungSection } from "./components/BeschaeftigungSection";
import { QualifikationenSection } from "./components/QualifikationenSection";
import { DokumenteSection } from "./components/DokumenteSection";
import { AccordionSection } from "./components/AccordionSection";

function mapRoleToMarker(role: string): "GF" | "PDL" | "PFK" | "PHK" | "VW" {
  const roleMap: Record<string, "GF" | "PDL" | "PFK" | "PHK" | "VW"> = {
    admin: "GF",
    coordinator: "PDL",
    caregiver: "PFK",
    pflegehilfe: "PHK",
    billing: "VW",
  };
  return roleMap[role] || "VW";
}

type AccordionId = "personal" | "kontakt" | "angaben" | "arbeit";

export default function ProfilPage() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [settingsInitialized, setSettingsInitialized] = useState(false);

  const [staff, setStaff] = useState<ProfileStaff | null>(null);
  const [staffLoading, setStaffLoading] = useState(true);
  const [qualifications, setQualifications] = useState<ProfileQualification[] | null>(null);
  const [qualificationsLoading, setQualificationsLoading] = useState(true);
  const [documents, setDocuments] = useState<StaffDocument[] | null>(null);
  const [documentsLoading, setDocumentsLoading] = useState(true);

  const [expandedAccordion, setExpandedAccordion] = useState<AccordionId | null>("personal");

  const loadStaffData = useCallback(async () => {
    try {
      const data = await getProfileStaff();
      setStaff(data);
      if (data.id) {
        getProfileQualifications(data.id)
          .then(setQualifications)
          .catch(() => setQualifications([]))
          .finally(() => setQualificationsLoading(false));
        getProfileDocumentsByStaff(data.id)
          .then(setDocuments)
          .catch(() => setDocuments([]))
          .finally(() => setDocumentsLoading(false));
      } else {
        setQualificationsLoading(false);
        setDocumentsLoading(false);
      }
    } catch {
      setStaff(null);
      setQualificationsLoading(false);
      setDocumentsLoading(false);
    } finally {
      setStaffLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadStaffData();
    }
  }, [user, loadStaffData]);

  if (user && !initialized) {
    setFirstName(user.firstName || "");
    setLastName(user.lastName || "");
    setEmail(user.email || "");
    setInitialized(true);
  }

  if (user && !settingsInitialized) {
    setSettingsInitialized(true);
    apiClient
      .get<{ data: { settings?: { phone?: string } } }>("/api/v1/users/me")
      .then((res) => {
        if (res.data?.settings?.phone) {
          setPhone(res.data.settings.phone);
        }
      })
      .catch(() => {});
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Laden…</p>
      </div>
    );
  }

  if (!user) return null;

  const roleMarker = mapRoleToMarker(user.role);

  async function handleSavePersonal(e: React.FormEvent) {
    e.preventDefault();
    setSavingPersonal(true);
    try {
      await apiClient.patch("/api/v1/users/me", {
        firstName,
        lastName,
        email,
      });
      await apiClient.patch("/api/v1/users/me/settings", {
        phone,
      });
      toast.success("Persönliche Daten gespeichert");
    } catch {
      toast.error("Fehler beim Speichern");
    } finally {
      setSavingPersonal(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwörter stimmen nicht überein");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Passwort muss mindestens 8 Zeichen lang sein");
      return;
    }
    setSavingPassword(true);
    try {
      await apiClient.patch("/api/v1/users/me/password", {
        oldPassword,
        newPassword,
      });
      toast.success("Passwort geändert");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Fehler";
      toast.error(
        msg.includes("403") || msg.includes("incorrect")
          ? "Aktuelles Passwort ist falsch"
          : "Fehler beim Ändern"
      );
    } finally {
      setSavingPassword(false);
    }
  }

  const genderLabel = roleMarker
    ? {
        GF: "Geschäftsführung",
        PDL: "Pflegedienstleitung",
        PFK: "Pflegefachkraft",
        PHK: "Pflegehilfskraft",
        VW: "Verwaltung",
      }[roleMarker]
    : null;

  function handleAccordionToggle(id: string) {
    setExpandedAccordion((prev) => (prev === id ? null : (id as AccordionId)));
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-8">
      <h1 className="text-2xl font-bold text-[var(--brand-ink)] mb-6 flex items-center gap-2">
        <User className="w-6 h-6" aria-hidden="true" />
        Mein Profil
      </h1>

      {/* ── Desktop: responsive grid ── */}
      <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-start">
        {/* Persönliche Daten */}
        <div className="md:col-span-1">
          <div className="bg-white border border-gray-200 rounded-xl p-6 h-full">
            <h2 className="text-lg font-semibold text-[var(--brand-ink)] mb-4">
              Persönliche Daten
            </h2>
            <form onSubmit={handleSavePersonal} className="space-y-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
                  Vorname
                </label>
                <input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
                  Nachname
                </label>
                <input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  E-Mail
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                  Telefon
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+49 …"
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                disabled={savingPersonal}
                className="px-6 py-2.5 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2"
              >
                {savingPersonal ? "Speichern…" : "Speichern"}
              </button>
            </form>
          </div>
        </div>

        {/* Passwort ändern */}
        <div className="md:col-span-1">
          <div className="bg-white border border-gray-200 rounded-xl p-6 h-full">
            <h2 className="text-lg font-semibold text-[var(--brand-ink)] mb-4 flex items-center gap-2">
              <Key className="w-5 h-5" aria-hidden="true" />
              Passwort ändern
            </h2>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label
                  htmlFor="oldPassword"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Aktuelles Passwort
                </label>
                <input
                  id="oldPassword"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label
                  htmlFor="newPassword"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Neues Passwort
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Neues Passwort bestätigen
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="px-6 py-2.5 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50 min-h-[44px] min-w-[44px] focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2"
              >
                {savingPassword ? "Ändern…" : "Passwort ändern"}
              </button>
            </form>
          </div>
        </div>

        {/* Meine Rolle — col-span-2 */}
        <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">
          <div className="bg-white border border-gray-200 rounded-xl p-6 h-full">
            <h2 className="text-lg font-semibold text-[var(--brand-ink)] mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5" aria-hidden="true" />
              Meine Rolle
            </h2>
            <div className="flex items-center gap-4 p-4 bg-[var(--brand-mist)] rounded-lg">
              <div className="w-12 h-12 rounded-full bg-[var(--brand-slate)] text-white flex items-center justify-center text-lg font-semibold shrink-0">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[var(--brand-ink)] capitalize">
                  {user.role === "super_admin"
                    ? "Administrator"
                    : user.role === "admin"
                      ? "Geschäftsführung"
                      : user.role === "coordinator"
                        ? "Pflegedienstleitung"
                        : user.role === "caregiver"
                          ? "Pflegefachkraft"
                          : user.role === "pflegehilfe"
                            ? "Pflegehilfskraft"
                            : user.role === "billing"
                              ? "Verwaltung"
                              : user.role}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <RechteprofilBadge role={roleMarker} size="sm" />
                  <span className="text-xs text-gray-500">Nur durch Administrator änderbar</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Kontaktdaten */}
        <div className="md:col-span-1">
          <KontaktdatenSection staff={staff} loading={staffLoading} onUpdated={loadStaffData} />
        </div>

        {/* Privatadresse */}
        <div className="md:col-span-1">
          <PrivatadresseSection staff={staff} loading={staffLoading} onUpdated={loadStaffData} />
        </div>

        {/* Notfallkontakt */}
        <div className="md:col-span-1">
          <NotfallkontaktSection staff={staff} loading={staffLoading} onUpdated={loadStaffData} />
        </div>

        {/* Persönliche Angaben */}
        <div className="md:col-span-1">
          <PersoenlicheAngabenSection
            staff={staff}
            loading={staffLoading}
            onUpdated={loadStaffData}
          />
        </div>

        {/* Lohndaten (readonly) */}
        <div className="md:col-span-1">
          <LohndatenSection staff={staff} loading={staffLoading} />
        </div>

        {/* Beschäftigung (readonly) */}
        <div className="md:col-span-1">
          <BeschaeftigungSection staff={staff} loading={staffLoading} />
        </div>

        {/* Qualifikationen (col-span-2) */}
        <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">
          <QualifikationenSection
            qualifications={qualifications}
            loading={qualificationsLoading}
            staffId={staff?.id || null}
          />
        </div>

        {/* Dokumente (col-span-2) */}
        <div className="md:col-span-2 lg:col-span-2 xl:col-span-2">
          <DokumenteSection
            documents={documents}
            loading={documentsLoading}
            staffId={staff?.id || null}
          />
        </div>
      </div>

      {/* ── Mobile (<md): accordion pattern ── */}
      <div className="block md:hidden space-y-3">
        {/* Tab 1: Persönliche Daten & Sicherheit */}
        <AccordionSection
          id="personal"
          title="Persönliche Daten &amp; Sicherheit"
          icon={<User className="w-5 h-5" aria-hidden="true" />}
          expanded={expandedAccordion === "personal"}
          onToggle={handleAccordionToggle}
        >
          <div className="space-y-4">
            <form onSubmit={handleSavePersonal} className="space-y-3">
              <div>
                <label
                  htmlFor="mob-firstName"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Vorname
                </label>
                <input
                  id="mob-firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label
                  htmlFor="mob-lastName"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Nachname
                </label>
                <input
                  id="mob-lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="mob-email" className="block text-sm font-medium text-gray-700 mb-1">
                  E-Mail
                </label>
                <input
                  id="mob-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="mob-phone" className="block text-sm font-medium text-gray-700 mb-1">
                  Telefon
                </label>
                <input
                  id="mob-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+49 …"
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                disabled={savingPersonal}
                className="w-full py-2.5 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50 min-h-[44px] focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2"
              >
                {savingPersonal ? "Speichern…" : "Persönliche Daten speichern"}
              </button>
            </form>

            <hr className="border-gray-200" />

            <div>
              <h3 className="text-sm font-semibold text-[var(--brand-ink)] mb-3 flex items-center gap-2">
                <Key className="w-4 h-4" aria-hidden="true" />
                Passwort ändern
              </h3>
              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label
                    htmlFor="mob-oldPassword"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Aktuelles Passwort
                  </label>
                  <input
                    id="mob-oldPassword"
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    required
                    className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                  />
                </div>
                <div>
                  <label
                    htmlFor="mob-newPassword"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Neues Passwort
                  </label>
                  <input
                    id="mob-newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                  />
                </div>
                <div>
                  <label
                    htmlFor="mob-confirmPassword"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Neues Passwort bestätigen
                  </label>
                  <input
                    id="mob-confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    className="w-full h-11 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="w-full py-2.5 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50 min-h-[44px] focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2"
                >
                  {savingPassword ? "Ändern…" : "Passwort ändern"}
                </button>
              </form>
            </div>

            <hr className="border-gray-200" />

            <div>
              <h3 className="text-sm font-semibold text-[var(--brand-ink)] mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4" aria-hidden="true" />
                Meine Rolle
              </h3>
              <div className="flex items-center gap-3 p-3 bg-[var(--brand-mist)] rounded-lg">
                <div className="w-10 h-10 rounded-full bg-[var(--brand-slate)] text-white flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--brand-ink)] truncate">
                    {user.role === "super_admin"
                      ? "Administrator"
                      : user.role === "admin"
                        ? "Geschäftsführung"
                        : user.role === "coordinator"
                          ? "Pflegedienstleitung"
                          : user.role === "caregiver"
                            ? "Pflegefachkraft"
                            : user.role === "pflegehilfe"
                              ? "Pflegehilfskraft"
                              : user.role === "billing"
                                ? "Verwaltung"
                                : user.role}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <RechteprofilBadge role={roleMarker} size="sm" />
                    <span className="text-xs text-gray-400">Nur durch Administrator änderbar</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </AccordionSection>

        {/* Tab 2: Kontakt & Adresse */}
        <AccordionSection
          id="kontakt"
          title="Kontakt &amp; Adresse"
          icon={<MapPin className="w-5 h-5" aria-hidden="true" />}
          expanded={expandedAccordion === "kontakt"}
          onToggle={handleAccordionToggle}
        >
          <div className="space-y-4">
            <KontaktdatenSection staff={staff} loading={staffLoading} onUpdated={loadStaffData} />
            <PrivatadresseSection staff={staff} loading={staffLoading} onUpdated={loadStaffData} />
            <NotfallkontaktSection staff={staff} loading={staffLoading} onUpdated={loadStaffData} />
          </div>
        </AccordionSection>

        {/* Tab 3: Persönliche Angaben */}
        <AccordionSection
          id="angaben"
          title="Persönliche Angaben"
          icon={<UserCircle className="w-5 h-5" aria-hidden="true" />}
          expanded={expandedAccordion === "angaben"}
          onToggle={handleAccordionToggle}
        >
          <PersoenlicheAngabenSection
            staff={staff}
            loading={staffLoading}
            onUpdated={loadStaffData}
          />
        </AccordionSection>

        {/* Tab 4: Arbeit & Dokumente */}
        <AccordionSection
          id="arbeit"
          title="Arbeit &amp; Dokumente"
          icon={<Briefcase className="w-5 h-5" aria-hidden="true" />}
          expanded={expandedAccordion === "arbeit"}
          onToggle={handleAccordionToggle}
        >
          <div className="space-y-4">
            <LohndatenSection staff={staff} loading={staffLoading} />
            <BeschaeftigungSection staff={staff} loading={staffLoading} />
            <QualifikationenSection
              qualifications={qualifications}
              loading={qualificationsLoading}
              staffId={staff?.id || null}
            />
            <DokumenteSection
              documents={documents}
              loading={documentsLoading}
              staffId={staff?.id || null}
            />
          </div>
        </AccordionSection>
      </div>
    </div>
  );
}
