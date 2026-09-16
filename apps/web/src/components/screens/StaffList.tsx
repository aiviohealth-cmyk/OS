"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { type User, getUsers } from "@/lib/api/users";
import { type StaffMember, getStaffList } from "@/lib/api/staff";
import {
  Users,
  Search,
  AlertTriangle,
  Mail,
  Smartphone,
  MapPin,
  UserPlus,
  X,
  ChevronRight,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { EmptyState } from "../ui/EmptyState";
import { EditUserModal } from "../nutzerverwaltung/EditUserModal";

// ─── Types ───────────────────────────────────────────────────────────────────

interface StaffListProps {
  onStaffSelect?: (staffId: string) => void;
}

type RoleGroup = "geschaeftsfuehrung" | "pflegedienstleitung" | "versorgung" | "verwaltung";

interface RoleGroupMeta {
  key: RoleGroup;
  label: string;
  roles: string[];
  order: number;
}

const ROLE_GROUPS: RoleGroupMeta[] = [
  { key: "geschaeftsfuehrung", label: "Geschäftsführung", roles: ["admin"], order: 0 },
  { key: "pflegedienstleitung", label: "Pflegedienstleitung", roles: ["coordinator"], order: 1 },
  { key: "versorgung", label: "Versorgung", roles: ["caregiver", "pflegehilfe"], order: 2 },
  { key: "verwaltung", label: "Verwaltung", roles: ["billing", "readonly"], order: 3 },
];

const ROLE_GROUP_MAP: Record<string, RoleGroup> = {
  admin: "geschaeftsfuehrung",
  coordinator: "pflegedienstleitung",
  caregiver: "versorgung",
  pflegehilfe: "versorgung",
  billing: "verwaltung",
  readonly: "verwaltung",
};

// ─── Qualifikations-Pills ─────────────────────────────────────────────────────

/**
 * Maps qualification shortcodes (from API catalog) to pill color tokens.
 * Covers both primary shortcode (from resolvePrimaryQualShortcode) and
 * individual catalog-qualification shortcodes.
 *
 * Shortcode → display-code mapping (PFK is 3-char display, DB has PPFK etc.):
 *   PPFK → PFK (Pflegefachkraft)
 *   PHK  → PHK (Pflegehilfskraft)
 *   LG1, PH LG1 → LG1
 *   LG2, PH LG2 → LG2
 *   FA           → FA  (fachfremde Assistenz)
 *   HI           → HI  (Hilfskraft)
 *   BE           → BE  (Betreuungskraft)
 *   HW, HWK      → HW  (Hauswirtschaft)
 *   VW           → VW  (Verwaltung)
 *   AUS, FSJ-BJD → AUS (Auszubildende)
 *   BK, PK, PA, PFA LG3, MFA LG3 → same code (add as needed)
 *
 * Unknown shortcodes (e.g. "SON") are silently omitted per Board spec.
 *
 * Defensive: if the API sends a full qualification name (e.g. "Pflegefachkraft")
 * as primaryQualificationShortcode instead of a shortcode, the resolveShortcode
 * function does a reverse-lookup on fullName to find the matching pill config.
 */
interface PillConfig {
  tintVar: string;
  textVar: string;
  displayCode?: string;
  fullName?: string;
}

const PILL_BY_SHORTCODE: Record<string, PillConfig> = {
  PPFK: {
    tintVar: "--q-fachkraft-tint",
    textVar: "--q-fachkraft-text",
    displayCode: "PFK",
    fullName: "Examinierte Pflegefachkraft",
  },
  PFK: {
    tintVar: "--q-fachkraft-tint",
    textVar: "--q-fachkraft-text",
    fullName: "Pflegefachassistenz",
  },
  PHK: {
    tintVar: "--q-fachkraft-tint",
    textVar: "--q-fachkraft-text",
    fullName: "Pflegehilfskraft",
  },
  LG1: {
    tintVar: "--q-hilfskraft-tint",
    textVar: "--q-hilfskraft-text",
    fullName: "Pflegehilfskraft LG 1",
  },
  "PH LG1": {
    tintVar: "--q-hilfskraft-tint",
    textVar: "--q-hilfskraft-text",
    displayCode: "LG1",
    fullName: "Pflegehilfskraft LG 1",
  },
  LG2: {
    tintVar: "--q-hilfskraft-tint",
    textVar: "--q-hilfskraft-text",
    fullName: "Pflegehilfskraft LG 2",
  },
  "PH LG2": {
    tintVar: "--q-hilfskraft-tint",
    textVar: "--q-hilfskraft-text",
    displayCode: "LG2",
    fullName: "Pflegehilfskraft LG 2",
  },
  FA: {
    tintVar: "--q-hilfskraft-tint",
    textVar: "--q-hilfskraft-text",
    fullName: "Fachfremde Assistenz",
  },
  HI: { tintVar: "--q-hilfskraft-tint", textVar: "--q-hilfskraft-text", fullName: "Hilfskraft" },
  BE: {
    tintVar: "--q-verwaltung-tint",
    textVar: "--q-verwaltung-text",
    fullName: "Betreuungskraft",
  },
  BK: {
    tintVar: "--q-verwaltung-tint",
    textVar: "--q-verwaltung-text",
    fullName: "Betreuungskraft",
  },
  HW: {
    tintVar: "--q-verwaltung-tint",
    textVar: "--q-verwaltung-text",
    fullName: "Hauswirtschaft",
  },
  HWK: {
    tintVar: "--q-verwaltung-tint",
    textVar: "--q-verwaltung-text",
    displayCode: "HW",
    fullName: "Hauswirtschaft",
  },
  VW: {
    tintVar: "--q-verwaltung-tint",
    textVar: "--q-verwaltung-text",
    fullName: "Verwaltungskraft",
  },
  AUS: {
    tintVar: "--q-verwaltung-tint",
    textVar: "--q-verwaltung-text",
    fullName: "Auszubildende:r",
  },
  "FSJ-BJD": {
    tintVar: "--q-verwaltung-tint",
    textVar: "--q-verwaltung-text",
    displayCode: "AUS",
    fullName: "Auszubildende:r (FSJ/BFD)",
  },
  PK: {
    tintVar: "--q-fachkraft-tint",
    textVar: "--q-fachkraft-text",
    fullName: "Palliative-Care-Fachkraft",
  },
  PA: {
    tintVar: "--q-fachkraft-tint",
    textVar: "--q-fachkraft-text",
    fullName: "Praxisanleiter Pflege",
  },
  "PFA LG3": {
    tintVar: "--q-hilfskraft-tint",
    textVar: "--q-hilfskraft-text",
    fullName: "Pflegefachassistenz LG 3",
  },
  "MFA LG3": {
    tintVar: "--q-hilfskraft-tint",
    textVar: "--q-hilfskraft-text",
    fullName: "Medizinische Fachangestellte LG 3",
  },
};

/**
 * Resolves a shortcode or full qualification name to a valid pill config key.
 * 1. Direct lookup in PILL_BY_SHORTCODE
 * 2. Reverse lookup by fullName (defensive: BE might send full text)
 * Returns the matched key or undefined.
 */
function resolvePillKey(value: string): string | undefined {
  if (PILL_BY_SHORTCODE[value]) return value;
  const byFullName = Object.entries(PILL_BY_SHORTCODE).find(([_, cfg]) => cfg.fullName === value);
  return byFullName?.[0];
}

/**
 * Renders qualification shortcode pills for a user.
 * Uses `qualifications` array (from BE catalog) when available.
 * Falls back to primaryQualificationShortcode.
 * Unknown shortcodes (e.g. "SON") are silently omitted.
 * Defensive: full-name reverse lookup if BE sends Volltext.
 */
function renderQualPills(user: User): React.ReactNode {
  const codes: string[] = [];
  if (user.qualifications && user.qualifications.length > 0) {
    codes.push(...user.qualifications);
  } else if (user.primaryQualificationShortcode) {
    codes.push(user.primaryQualificationShortcode);
  }
  const resolvedCodes = codes.map(resolvePillKey).filter((k): k is string => !!k);
  if (resolvedCodes.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Qualifikationen">
      {resolvedCodes.map((code) => {
        const pillCfg = PILL_BY_SHORTCODE[code]!;
        const displayCode = pillCfg.displayCode ?? code;
        return (
          <li
            key={code}
            className="inline-flex items-center px-2 rounded-full text-[11px] font-bold leading-none"
            style={{
              height: 22,
              backgroundColor: `var(${pillCfg.tintVar})`,
              color: `var(${pillCfg.textVar})`,
            }}
            title={pillCfg.fullName ?? displayCode}
          >
            {displayCode}
          </li>
        );
      })}
    </ul>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(firstName?: string, lastName?: string): string {
  const f = firstName?.[0] ?? "";
  const l = lastName?.[0] ?? "";
  const m = firstName?.[1] ?? "";
  return `${f}${m}${l}`.toUpperCase().slice(0, 3);
}

function getStandortLabel(user: User): string {
  if (user.scopeLevel === "tenant") return "Alle Standorte";
  if (user.scopeLevel === "sub_tenant")
    return user.subTenantIds?.length
      ? `${user.subTenantIds.length} Standort(e)`
      : "Einzelner Standort";
  return "";
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  let normalized = digits;
  if (normalized.startsWith("0")) {
    normalized = `49${normalized.slice(1)}`;
  }
  if (normalized.startsWith("49") && normalized.length >= 11) {
    const country = "+49";
    const area = normalized.slice(2, 5);
    const rest = normalized.slice(5);
    const groups: string[] = [];
    for (let i = 0; i < rest.length; i += 3) {
      groups.push(rest.slice(i, i + 3));
    }
    return `${country} ${area} ${groups.join(" ")}`;
  }
  return phone;
}

// ─── Einladen-Dialog (Handoff 7.6) ────────────────────────────────────────────

function InviteDialog({
  onClose,
  onInvited,
}: {
  onClose: () => void;
  onInvited: (email: string) => void;
}) {
  const uid = React.useId();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("caregiver");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const ROLE_OPTIONS = [
    { value: "caregiver", label: "Pflegekraft" },
    { value: "coordinator", label: "Pflegedienstleitung / Koordination" },
    { value: "billing", label: "Abrechnung" },
    { value: "admin", label: "Administration" },
    { value: "readonly", label: "Lesezugriff" },
  ];

  const inputClass = (hasError: boolean) =>
    `w-full px-3 py-3 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
      hasError
        ? "border-red-400 focus:ring-red-400"
        : "border-gray-300 focus:ring-[var(--brand-ink)]"
    }`;

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("E-Mail ist erforderlich");
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setError("Vor- und Nachname sind erforderlich");
      return;
    }

    setIsLoading(true);
    try {
      const token = localStorage.getItem("auth-token");
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
      const res = await fetch(`${apiUrl}/api/v1/auth/invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: email.trim(),
          role,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.inviteToken) {
          const origin = typeof window !== "undefined" ? window.location.origin : "";
          setInviteLink(`${origin}/invite/accept?token=${data.inviteToken}`);
        }
        setSuccess(true);
        onInvited(email.trim());
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setError("Diese E-Mail-Adresse ist bereits vorhanden.");
      } else if (res.status === 403) {
        setError("Keine Berechtigung zum Einladen.");
      } else {
        setError(data.error ?? "Einladung fehlgeschlagen.");
      }
    } catch {
      setError("Verbindungsfehler.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      // biome-ignore lint/a11y/useSemanticElements: overlay div for full-screen modal positioning
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${uid}-title`}
    >
      <BackdropOverlay onClick={onClose} className="bg-black/40" />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <h2 id={`${uid}-title`} className="text-lg font-semibold text-gray-800">
            Mitarbeitende einladen
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {success ? (
          <div className="space-y-4 py-2 text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <svg
                className="w-6 h-6 text-green-600"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div>
              <p className="font-medium text-gray-800">Einladung erstellt</p>
              <p className="text-sm text-gray-500 mt-1">
                <strong>{email}</strong> wurde angelegt.
              </p>
            </div>
            {inviteLink && (
              <div className="bg-[var(--brand-mist)] border border-gray-200 rounded-lg p-3 text-left space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-ink)]">
                  Einladungslink
                </p>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={inviteLink}
                    className="flex-1 min-w-0 text-xs bg-white border border-gray-300 rounded px-2 py-1.5 text-gray-700 select-all focus:outline-none focus:ring-1 focus:ring-[var(--brand-ink)]"
                    onFocus={(e) => e.target.select()}
                    aria-label="Einladungslink"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(inviteLink);
                      setLinkCopied(true);
                      setTimeout(() => setLinkCopied(false), 2000);
                    }}
                    className="flex-shrink-0 px-3 py-1.5 bg-[var(--brand-ink)] text-white text-xs font-medium rounded hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
                    aria-label="Link kopieren"
                  >
                    {linkCopied ? "Kopiert!" : "Kopieren"}
                  </button>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] bg-[var(--brand-ink)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] transition-colors"
            >
              Fertig
            </button>
          </div>
        ) : (
          <form onSubmit={handleInvite} noValidate className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${uid}-firstName`}
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Vorname{" "}
                  <span aria-hidden="true" className="text-red-500">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-firstName`}
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className={inputClass(false)}
                />
              </div>
              <div>
                <label
                  htmlFor={`${uid}-lastName`}
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Nachname{" "}
                  <span aria-hidden="true" className="text-red-500">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-lastName`}
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={inputClass(false)}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor={`${uid}-email`}
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                E-Mail{" "}
                <span aria-hidden="true" className="text-red-500">
                  *
                </span>
              </label>
              <input
                id={`${uid}-email`}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass(false)}
              />
            </div>
            <div>
              <label
                htmlFor={`${uid}-role`}
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Rolle
              </label>
              <select
                id={`${uid}-role`}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={`${inputClass(false)} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")] bg-no-repeat bg-[right_12px_center]`}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="flex-1 min-h-[48px] bg-white text-gray-600 rounded-lg text-sm font-medium border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 min-h-[48px] bg-[var(--brand-ink)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Einladung läuft…" : "Einladen"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Table Row (Delta 19, 20, 21, 22, 23, 24, 25) ────────────────────────────

function StaffTableRow({
  user,
  onEdit,
}: {
  user: User;
  onEdit: (userId: string) => void;
}) {
  const initials = getInitials(user.firstName, user.lastName);

  return (
    <tr className="group hover:bg-gray-50 transition-colors" style={{ height: 56 }}>
      {/* Avatar 36px — P20 grid: 36px */}
      <td className="py-0" style={{ width: 36, padding: "0 16px" }}>
        <div className="flex items-center justify-center" style={{ height: 56 }}>
          <div
            className="rounded-full flex items-center justify-center text-white shrink-0"
            style={{
              width: 36,
              height: 36,
              backgroundColor: "#1A1A2E",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.02em",
            }}
          >
            {initials}
          </div>
        </div>
      </td>

      {/* Name 14/600 Ink — P20 grid: 200px */}
      <td className="py-0" style={{ width: 200, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          <span
            className="truncate"
            style={{ fontSize: 14, fontWeight: 600, color: "var(--brand-ink)" }}
          >
            {user.firstName} {user.lastName}
          </span>
        </div>
      </td>

      {/* Qualifikation — P20 grid: 170px, P23 */}
      <td className="py-0" style={{ width: 170, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56, gap: 6 }}>
          {renderQualPills(user)}
        </div>
      </td>

      {/* E-Mail — P20 grid: 1fr (min 150px), P24 icon 14px gray-500 */}
      <td className="py-0" style={{ minWidth: 150, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          <div className="flex items-center gap-2" style={{ fontSize: 13, color: "#374151" }}>
            <Mail className="w-[14px] h-[14px] text-gray-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{user.email}</span>
          </div>
        </div>
      </td>

      {/* Mobil — P20 grid: 150px, P24 icon smartphone, empty = blank */}
      <td className="py-0" style={{ width: 150, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          {user.mobilePhone ? (
            <div className="flex items-center gap-2" style={{ fontSize: 13, color: "#374151" }}>
              <Smartphone className="w-[14px] h-[14px] text-gray-500 shrink-0" aria-hidden="true" />
              <span className="truncate">{formatPhone(user.mobilePhone)}</span>
            </div>
          ) : (
            <span style={{ fontSize: 13, color: "#374151" }}>&nbsp;</span>
          )}
        </div>
      </td>

      {/* Standort — P20 grid: 140px, P24 icon map-pin */}
      <td className="py-0" style={{ width: 140, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          <div className="flex items-center gap-2" style={{ fontSize: 13, color: "#374151" }}>
            <MapPin className="w-[14px] h-[14px] text-gray-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{getStandortLabel(user)}</span>
          </div>
        </div>
      </td>

      {/* Aktion: IconButton chevron-right 36px — P25, P20 grid: 36px */}
      <td className="py-0" style={{ width: 36, padding: "0 16px" }}>
        <div className="flex items-center justify-center" style={{ height: 56 }}>
          <button
            type="button"
            onClick={() => onEdit(user.id)}
            className="flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
            style={{ width: 36, height: 36, background: "transparent" }}
            aria-label="Profil öffnen"
          >
            <ChevronRight className="w-4 h-4 text-gray-500" aria-hidden="true" />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── StaffList Implementation ─────────────────────────────────────────────────

const StaffListImpl: React.FC<StaffListProps> = ({ onStaffSelect }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitedEmails, setInvitedEmails] = useState<string[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [staffMembers, setStaffMembers] = useState<(StaffMember & { id: string })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [usersData, staffData] = await Promise.all([getUsers(), getStaffList()]);
        setUsers(usersData);
        setStaffMembers(staffData as (StaffMember & { id: string })[]);
      } catch (err) {
        console.error("Failed to load data:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const displayUsers = useMemo(() => {
    if (users.length > 0) return users;
    if (staffMembers.length === 0) return [];
    return staffMembers.map((sm) => ({
      id: sm.userId,
      firstName: sm.firstName,
      lastName: sm.lastName,
      email: sm.email,
      role: "caregiver" as string,
      scopeLevel: "tenant" as const,
      subTenantIds: [],
      phone: sm.phone ?? null,
      mobilePhone: sm.mobilePhone ?? null,
      street: sm.street ?? null,
      houseNumber: sm.houseNumber ?? null,
      postalCode: sm.postalCode ?? null,
      city: sm.city ?? null,
      status: sm.status ?? null,
      qualifications: null as string[] | null,
      primaryQualification: sm.primaryQualification ?? null,
      primaryQualificationShortcode: sm.primaryQualificationShortcode ?? null,
      driverLicenseClass: sm.driverLicenseClass ?? null,
    }));
  }, [users, staffMembers]);

  const groupedUsers = useMemo(() => {
    const filtered = searchQuery.trim()
      ? displayUsers.filter(
          (u) =>
            u.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (u.primaryQualification ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
            (u.primaryQualificationShortcode ?? "")
              .toLowerCase()
              .includes(searchQuery.toLowerCase()) ||
            (u.qualifications ?? []).some((q: string) =>
              q.toLowerCase().includes(searchQuery.toLowerCase())
            )
        )
      : displayUsers;

    const groups: Record<RoleGroup, User[]> = {
      geschaeftsfuehrung: [],
      pflegedienstleitung: [],
      versorgung: [],
      verwaltung: [],
    };

    for (const user of filtered) {
      const group = ROLE_GROUP_MAP[user.role] ?? "verwaltung";
      groups[group].push(user);
    }

    return groups;
  }, [displayUsers, searchQuery]);

  const totalFiltered = Object.values(groupedUsers).reduce((sum, arr) => sum + arr.length, 0);

  function handleInvited(email: string) {
    setInvitedEmails((prev) => [...prev, email]);
  }

  function handleEdit(userId: string) {
    setEditingUserId(userId);
  }

  function handleUserUpdated(user: User) {
    setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)));
  }

  const activeGroupCount = useMemo(
    () => ROLE_GROUPS.filter((g) => groupedUsers[g.key].length > 0).length,
    [groupedUsers]
  );

  return (
    <div className="pb-4">
      {inviteOpen && (
        <InviteDialog onClose={() => setInviteOpen(false)} onInvited={handleInvited} />
      )}

      {/* Header — P17: SearchField 320px · count · Einladen right-aligned, single row */}
      <div className="flex items-center gap-3 mb-5">
        <div className="w-[320px]">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="staff-search"
              type="text"
              placeholder="Nach Name oder Qualifikation suchen …"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 h-9 rounded-md border border-gray-200 bg-white text-[14px] text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent transition-colors"
            />
          </div>
        </div>
        <p className="text-[13px] text-gray-500 whitespace-nowrap">
          {totalFiltered} Mitarbeitende in {activeGroupCount} Bereichen
        </p>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 bg-[var(--brand-ink)] text-white text-[14px] font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
          style={{ fontSize: 14, fontWeight: 500, height: 36 }}
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          Einladen
        </button>
      </div>

      {/* Content */}
      <div aria-live="polite" aria-atomic="true">
        {invitedEmails.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800 mb-4">
            <strong>
              {invitedEmails.length} Einladung{invitedEmails.length > 1 ? "en" : ""} ausstehend
            </strong>
            – E-Mail-Zustellung nach DNS-Konfiguration.
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-sm text-gray-500">Wird geladen...</p>
          </div>
        ) : totalFiltered > 0 ? (
          <div className="space-y-5">
            {ROLE_GROUPS.map((group) => {
              const items = groupedUsers[group.key];
              if (items.length === 0) return null;

              return (
                <div key={group.key}>
                  {/* Group label OUTSIDE card — P18: overline 11/700 uppercase 0.12em Gray-500 + counter Gray-400 */}
                  <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">
                    {group.label}
                    <span className="ml-0.5 text-[11px] font-bold text-gray-400">
                      · {items.length}
                    </span>
                  </h3>

                  {/* Card — P20: no header row inside */}
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    {/* Desktop table — P19: no thead, P20: grid rows */}
                    <div className="hidden md:block">
                      <table
                        className="w-full"
                        style={{ borderCollapse: "collapse", tableLayout: "auto" }}
                      >
                        <tbody>
                          {items.map((user, idx) => (
                            <React.Fragment key={user.id}>
                              {idx > 0 && (
                                <tr>
                                  <td colSpan={7} className="px-0 py-0">
                                    <div className="h-px bg-gray-100 mx-0" />
                                  </td>
                                </tr>
                              )}
                              <StaffTableRow user={user} onEdit={handleEdit} />
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="md:hidden divide-y divide-gray-100">
                      {items.map((user) => (
                        <MobileStaffCard key={user.id} user={user} onEdit={handleEdit} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={searchQuery ? Search : Users}
            title={searchQuery ? "Keine Treffer" : "Noch keine Mitarbeitenden"}
            description={
              searchQuery
                ? "Keine Mitarbeitenden für diese Suche gefunden."
                : "Füge deine:n erste:n Mitarbeitende:n hinzu, um zu starten."
            }
            action={
              searchQuery
                ? { label: "Filter zurücksetzen", onClick: () => setSearchQuery("") }
                : { label: "Mitarbeitende einladen", onClick: () => setInviteOpen(true) }
            }
            emptyStateType={searchQuery ? "filtered-empty" : "first-use"}
            filterPills={searchQuery ? [`Suche: "${searchQuery}"`] : []}
          />
        )}
      </div>

      {editingUserId && (
        <EditUserModal
          isOpen
          onClose={() => setEditingUserId(null)}
          user={displayUsers.find((u) => u.id === editingUserId) ?? null}
          onUpdated={handleUserUpdated}
          isAdmin
        />
      )}
    </div>
  );
};

// ─── Mobile Staff Card ────────────────────────────────────────────────────────

function MobileStaffCard({
  user,
  onEdit,
}: {
  user: User;
  onEdit: (userId: string) => void;
}) {
  const initials = getInitials(user.firstName, user.lastName);

  return (
    <div className="px-4 py-3 flex items-start gap-3">
      <div className="shrink-0">
        <div
          className="rounded-full flex items-center justify-center text-white text-[12px] font-semibold"
          style={{ width: 36, height: 36, backgroundColor: "#1A1A2E" }}
        >
          {initials}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-semibold text-[var(--brand-ink)]">
            {user.firstName} {user.lastName}
          </p>
          <button
            type="button"
            onClick={() => onEdit(user.id)}
            className="flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
            style={{ width: 36, height: 36 }}
            aria-label="Profil öffnen"
          >
            <ChevronRight className="w-4 h-4 text-gray-500" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-1.5">{renderQualPills(user)}</div>
        <div className="mt-2 space-y-1">
          <div className="flex items-center gap-1.5 text-[13px] text-gray-700">
            <Mail className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{user.email}</span>
          </div>
          {user.mobilePhone && (
            <div className="flex items-center gap-1.5 text-[13px] text-gray-700">
              <Smartphone className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
              <span className="truncate">{formatPhone(user.mobilePhone)}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[13px] text-gray-700">
            <MapPin className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{getStandortLabel(user)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Error Boundary ──────────────────────────────────────────────────────────

class StaffListErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
          <EmptyState
            icon={AlertTriangle}
            title="Ein Fehler ist aufgetreten"
            description="Die Mitarbeitendenliste konnte nicht geladen werden."
            emptyStateType="error-empty"
            iconClassName="h-20 w-20 md:h-28 md:w-28 text-[var(--orange-500)]"
          />
        </div>
      );
    }

    return this.props.children;
  }
}

// ─── Exports ──────────────────────────────────────────────────────────────────

const StaffListWithErrorBoundary: React.FC<StaffListProps> = (props) => (
  <StaffListErrorBoundary>
    <StaffListImpl {...props} />
  </StaffListErrorBoundary>
);

export { StaffListWithErrorBoundary as StaffList };
