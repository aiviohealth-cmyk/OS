"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { type User, getUsers, updateUserRoles } from "@/lib/api/users";
import { type StaffMember, getStaffList, getCatalogQualifications } from "@/lib/api/staff";
import { Users, Search, AlertTriangle, Mail, Phone, MapPin, UserPlus, X } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { EmptyState } from "../ui/EmptyState";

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
  {
    key: "versorgung",
    label: "Versorgung",
    roles: ["caregiver", "pflegehilfe"],
    order: 2,
  },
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

// ─── Qualifikations-Pills (NRW-Katalog) ──────────────────────────────────────

interface QualMapping {
  code: string;
  label: string;
  color: string;
}

const NRW_QUAL_MAP: Record<string, QualMapping> = {
  PFK: { code: "PFK", label: "Pflegefachkraft", color: "bg-[var(--q-fachkraft)] text-white" },
  PHK: { code: "PHK", label: "Pflegehilfskraft", color: "bg-[var(--q-hilfskraft)] text-white" },
  BTR: { code: "BTR", label: "Betreuungskraft", color: "bg-[var(--q-betreuung)] text-white" },
  HWS: { code: "HWS", label: "Hauswirtschaft", color: "bg-[var(--q-hauswirtschaft)] text-white" },
  PFL: {
    code: "PFL",
    label: "Pflegefachkraft (ex. Anerkennung)",
    color: "bg-[var(--q-fachkraft)] text-white",
  },
  PA: { code: "PA", label: "Praxisanleiter", color: "bg-[var(--q-fachkraft)] text-white" },
  WBL: { code: "WBL", label: "Wohnbereichsleitung", color: "bg-[var(--q-fachkraft)] text-white" },
  VW: { code: "VW", label: "Verwaltung", color: "bg-[var(--q-verwaltung)] text-white" },
};

async function loadNRWQualifications(): Promise<Record<string, QualMapping>> {
  try {
    const catalog = await getCatalogQualifications("NW");
    const map: Record<string, QualMapping> = { ...NRW_QUAL_MAP };
    for (const qual of catalog) {
      const code = qual.name.toUpperCase().slice(0, 3);
      if (!map[code]) {
        map[code] = {
          code,
          label: qual.name,
          color: "bg-gray-500 text-white",
        };
      }
    }
    return map;
  } catch {
    return NRW_QUAL_MAP;
  }
}

function renderQualPills(user: User, qualMap: Record<string, QualMapping>): React.ReactNode {
  const quals: string[] = [];

  if (user.primaryQualification) {
    const code = user.primaryQualification.toUpperCase().slice(0, 3);
    quals.push(code);
  }

  if (quals.length === 0) {
    const roleCode = getRoleShortCode(user.role);
    const mapped = qualMap[roleCode];
    if (mapped) {
      quals.push(mapped.code);
    }
  }

  const MAX_VISIBLE = 3;
  const visible = quals.slice(0, MAX_VISIBLE);
  const remaining = quals.length - MAX_VISIBLE;

  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((code) => {
        const mapping = qualMap[code];
        return (
          <span
            key={code}
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium leading-tight ${
              mapping?.color ?? "bg-gray-400 text-white"
            }`}
            title={mapping?.label ?? code}
          >
            {mapping?.label ?? code}
          </span>
        );
      })}
      {remaining > 0 && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium leading-tight bg-gray-200 text-gray-600">
          +{remaining}
        </span>
      )}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getRoleShortCode(role: string): string {
  switch (role) {
    case "admin":
      return "GF";
    case "coordinator":
      return "PDL";
    case "caregiver":
      return "FK";
    case "pflegehilfe":
      return "PH";
    case "billing":
      return "VW";
    default:
      return role.slice(0, 2).toUpperCase();
  }
}

function getInitials(firstName?: string, lastName?: string): string {
  return `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase();
}

function getStatusColor(status?: string | null): string {
  if (!status || status === "active") return "bg-green-500";
  if (status === "inactive") return "bg-gray-400";
  if (status === "on_leave") return "bg-amber-500";
  return "bg-gray-400";
}

function getStandortLabel(user: User): string {
  if (user.scopeLevel === "tenant") return "Alle Standorte";
  if (user.scopeLevel === "sub_tenant")
    return user.subTenantIds?.length
      ? `${user.subTenantIds.length} Standort(e)`
      : "Einzelner Standort";
  return "-";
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

// ─── Table Row ────────────────────────────────────────────────────────────────

function StaffTableRow({
  user,
  qualMap,
  onEdit,
}: {
  user: User;
  qualMap: Record<string, QualMapping>;
  onEdit: (userId: string) => void;
}) {
  const initials = getInitials(user.firstName, user.lastName);
  const statusColor = getStatusColor(user.status);
  const roleCode = getRoleShortCode(user.role);

  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group">
      {/* Handzeichen-Avatar + Name */}
      <td className="px-3 py-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--brand-ink)] to-[var(--brand-slate)] flex items-center justify-center text-white text-sm font-bold shadow-sm">
              {initials}
            </div>
            <div
              className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full ${statusColor} ring-2 ring-white`}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-50 truncate">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-xs text-gray-500">{roleCode}</p>
          </div>
        </div>
      </td>

      {/* Qualifikations-Pills */}
      <td className="px-3 py-3">{renderQualPills(user, qualMap)}</td>

      {/* E-Mail */}
      <td className="px-3 py-3">
        <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
          <Mail className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[160px]">{user.email}</span>
        </div>
      </td>

      {/* Mobil */}
      <td className="px-3 py-3">
        <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
          <Phone className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[140px]">{user.mobilePhone ?? user.phone ?? "-"}</span>
        </div>
      </td>

      {/* Standort */}
      <td className="px-3 py-3">
        <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
          <MapPin className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[120px]">{getStandortLabel(user)}</span>
        </div>
      </td>

      {/* Aktion */}
      <td className="px-3 py-3 text-right">
        <button
          type="button"
          onClick={() => onEdit(user.id)}
          className="text-sm text-[var(--brand-ink)] dark:text-gray-400 hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] rounded"
        >
          Profil
        </button>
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
  const [qualMap, setQualMap] = useState<Record<string, QualMapping>>(NRW_QUAL_MAP);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [usersData, staffData, catalogMap] = await Promise.all([
          getUsers(),
          getStaffList(),
          loadNRWQualifications(),
        ]);
        setUsers(usersData);
        setStaffMembers(staffData as (StaffMember & { id: string })[]);
        setQualMap(catalogMap);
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
      primaryQualification: sm.primaryQualification ?? null,
      driverLicenseClass: sm.driverLicenseClass ?? null,
    }));
  }, [users, staffMembers]);

  const groupedUsers = useMemo(() => {
    const filtered = searchQuery.trim()
      ? displayUsers.filter(
          (u) =>
            u.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.email.toLowerCase().includes(searchQuery.toLowerCase())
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

  const activeGroupCount = useMemo(
    () => ROLE_GROUPS.filter((g) => groupedUsers[g.key].length > 0).length,
    [groupedUsers]
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      {inviteOpen && (
        <InviteDialog onClose={() => setInviteOpen(false)} onInvited={handleInvited} />
      )}

      {/* Header — Handoff 7.1.1 */}
      <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="min-w-0">
            <h1 className="text-h2 font-bold">Mitarbeiter:innen</h1>
            <p
              className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5"
              aria-live="polite"
              aria-atomic="true"
            >
              {totalFiltered} Mitarbeitende in {activeGroupCount} Bereichen
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] bg-[var(--brand-ink)] text-white text-sm font-medium rounded-lg hover:bg-[var(--brand-slate)] active:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2 shrink-0"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Einladen
          </button>
        </div>

        <Input
          id="staff-search"
          type="text"
          placeholder="Nach Name oder E-Mail suchen..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="mb-2 min-h-[44px]"
        />
      </div>

      {/* Content — 7.6: aria-live region for screenreader announcements */}
      <div className="px-4 py-4" aria-live="polite" aria-atomic="true">
        {invitedEmails.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800 mb-4">
            <strong>
              {invitedEmails.length} Einladung{invitedEmails.length > 1 ? "en" : ""} ausstehend
            </strong>{" "}
            – E-Mail-Zustellung nach DNS-Konfiguration.
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-body text-gray-600 dark:text-gray-400">Wird geladen...</p>
          </div>
        ) : totalFiltered > 0 ? (
          <div className="space-y-6">
            {ROLE_GROUPS.map((group) => {
              const items = groupedUsers[group.key];
              if (items.length === 0) return null;

              return (
                <div
                  key={group.key}
                  className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
                >
                  {/* Group header — Handoff 7.1.3 */}
                  <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">
                      {group.label.toUpperCase()}
                      <span className="ml-0.5 text-[11px] font-bold text-gray-400 dark:text-gray-500">
                        · {items.length}
                      </span>
                    </h3>
                  </div>

                  {/* Desktop table — 7.6: aria-live region in parent container; 7.7: native tabIndex on action buttons/inputs for keyboard accessibility */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                          <th
                            scope="col"
                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                          >
                            Name
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                          >
                            Qualifikation
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                          >
                            E-Mail
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                          >
                            Mobil
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                          >
                            Standort
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                          >
                            Aktion
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {items.map((user) => (
                          <StaffTableRow
                            key={user.id}
                            user={user}
                            qualMap={qualMap}
                            onEdit={handleEdit}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="md:hidden divide-y divide-gray-100 dark:divide-gray-800">
                    {items.map((user) => (
                      <MobileStaffCard
                        key={user.id}
                        user={user}
                        qualMap={qualMap}
                        onEdit={handleEdit}
                      />
                    ))}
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
                : "Fügen Sie Ihren ersten Mitarbeitenden hinzu, um zu starten."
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
    </div>
  );
};

// ─── Mobile Staff Card ────────────────────────────────────────────────────────

function MobileStaffCard({
  user,
  qualMap,
  onEdit,
}: {
  user: User;
  qualMap: Record<string, QualMapping>;
  onEdit: (userId: string) => void;
}) {
  const initials = getInitials(user.firstName, user.lastName);
  const statusColor = getStatusColor(user.status);

  return (
    <div className="px-4 py-3 flex items-start gap-3">
      <div className="relative flex-shrink-0">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--brand-ink)] to-[var(--brand-slate)] flex items-center justify-center text-white text-sm font-bold shadow-sm">
          {initials}
        </div>
        <div
          className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full ${statusColor} ring-2 ring-white`}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-50">
            {user.firstName} {user.lastName}
          </p>
          <button
            type="button"
            onClick={() => onEdit(user.id)}
            className="text-xs text-[var(--brand-ink)] dark:text-gray-400 hover:underline font-medium ml-2"
          >
            Profil
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{getRoleShortCode(user.role)}</p>
        <div className="mt-1.5">{renderQualPills(user, qualMap)}</div>
        <div className="mt-1.5 space-y-1">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Mail className="w-3 h-3" aria-hidden="true" />
            <span className="truncate">{user.email}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Phone className="w-3 h-3" aria-hidden="true" />
            <span>{user.mobilePhone ?? user.phone ?? "-"}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <MapPin className="w-3 h-3" aria-hidden="true" />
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
