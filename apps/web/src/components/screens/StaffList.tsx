"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { type User, getUsers } from "@/lib/api/users";
import { type StaffMember, getStaffList, getCatalogQualifications } from "@/lib/api/staff";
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

// ─── Qualifikations-Pills (NRW-Katalog) ──────────────────────────────────────

interface QualMapping {
  code: string;
  label: string;
}

type QualMapShape = { byNamePrefix: Record<string, QualMapping> };

/**
 * Builds a catalog lookup keyed by lowercase name prefix for fuzzy matching
 * against the user's free-text primaryQualification field.
 * Also stores the shortcode if available (from DB), falling back to 3-char uppercase slice.
 */
async function loadNRWQualifications(): Promise<{
  byNamePrefix: Record<string, QualMapping>;
}> {
  try {
    const catalog = await getCatalogQualifications("NW");
    const byNamePrefix: Record<string, QualMapping> = {};
    for (const qual of catalog) {
      const code = qual.shortcode ?? qual.name.toUpperCase().slice(0, 3);
      const prefix = qual.name.toLowerCase().slice(0, 20);
      if (!byNamePrefix[prefix]) {
        byNamePrefix[prefix] = { code, label: qual.name };
      }
    }
    return { byNamePrefix };
  } catch {
    return { byNamePrefix: {} };
  }
}

function getQualCode(user: User, qualMap: QualMapShape): string | null {
  if (!user.primaryQualification) return null;
  const needle = user.primaryQualification.toLowerCase().slice(0, 20);
  const match = qualMap.byNamePrefix[needle];
  if (match) return match.code;
  for (const [prefix, mapping] of Object.entries(qualMap.byNamePrefix)) {
    if (needle.startsWith(prefix) || prefix.startsWith(needle)) {
      return mapping.code;
    }
  }
  return null;
}

function renderQualPills(user: User, qualMap: QualMapShape): React.ReactNode {
  const codes: string[] = [];
  const code = getQualCode(user, qualMap);
  if (code) codes.push(code);

  const MAX_VISIBLE = 3;
  const visible = codes.slice(0, MAX_VISIBLE);

  if (visible.length === 0) {
    return <span className="text-[13px] text-gray-400">&mdash;</span>;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((c) => {
        const mapping = Object.values(qualMap.byNamePrefix).find((m) => m.code === c);
        return (
          <span
            key={c}
            className="inline-flex items-center px-1.5 rounded-full text-[11px] font-bold leading-none"
            style={{ height: 22, backgroundColor: "var(--q-pill-bg)", color: "var(--q-pill-fg)" }}
            title={mapping?.label ?? c}
          >
            {c}
          </span>
        );
      })}
    </div>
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

// ─── Table Row (Delta 20, 21, 22, 23, 24, 25) ─────────────────────────────────

function StaffTableRow({
  user,
  qualMap,
  onEdit,
}: {
  user: User;
  qualMap: QualMapShape;
  onEdit: (userId: string) => void;
}) {
  const initials = getInitials(user.firstName, user.lastName);

  return (
    <tr className="group hover:bg-gray-50 transition-colors">
      {/* Avatar 36px — P21 */}
      <td className="py-0" style={{ width: 36, padding: "0 16px" }}>
        <div className="flex items-center justify-center" style={{ height: 56 }}>
          <div
            className="rounded-full flex items-center justify-center text-white text-[12px] font-semibold shrink-0"
            style={{ width: 36, height: 36, backgroundColor: "#1A1A2E" }}
          >
            {initials}
          </div>
        </div>
      </td>

      {/* Name 14/600 Ink — P20 */}
      <td className="py-0" style={{ width: 200, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          <span className="text-[14px] font-semibold text-[var(--brand-ink)] truncate">
            {user.firstName} {user.lastName}
          </span>
        </div>
      </td>

      {/* Qualifikation — P20, P23 */}
      <td className="py-0" style={{ width: 170, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          {renderQualPills(user, qualMap)}
        </div>
      </td>

      {/* E-Mail — P20, P24 */}
      <td className="py-0" style={{ width: "1fr", minWidth: 150, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          <div className="flex items-center gap-2 text-[13px] text-gray-700">
            <Mail className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{user.email}</span>
          </div>
        </div>
      </td>

      {/* Mobil — P20, P24 */}
      <td className="py-0" style={{ width: 150, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          {user.mobilePhone ? (
            <div className="flex items-center gap-2 text-[13px] text-gray-700">
              <Smartphone className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
              <span className="truncate">{user.mobilePhone}</span>
            </div>
          ) : (
            <span className="text-[13px] text-gray-700">&nbsp;</span>
          )}
        </div>
      </td>

      {/* Standort — P20, P24 */}
      <td className="py-0" style={{ width: 140, padding: "0 16px" }}>
        <div className="flex items-center" style={{ height: 56 }}>
          <div className="flex items-center gap-2 text-[13px] text-gray-700">
            <MapPin className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{getStandortLabel(user)}</span>
          </div>
        </div>
      </td>

      {/* Aktion: IconButton chevron-right 36px — P25 */}
      <td className="py-0" style={{ width: 36, padding: "0 16px" }}>
        <div className="flex items-center justify-center" style={{ height: 56 }}>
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
  const [qualMap, setQualMap] = useState<QualMapShape>({ byNamePrefix: {} });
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
    <div className="pb-4">
      {inviteOpen && (
        <InviteDialog onClose={() => setInviteOpen(false)} onInvited={handleInvited} />
      )}

      {/* Header — P17: Single row: SearchField 320px · count 13px Gray-500 · Einladen */}
      <div className="flex items-center gap-4 mb-5">
        <div style={{ width: 320, flexShrink: 0 }}>
          <Input
            id="staff-search"
            type="text"
            placeholder="Nach Name oder Qualifikation suchen …"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <p className="text-[13px] text-gray-500 whitespace-nowrap">
          {totalFiltered} Mitarbeitende in {activeGroupCount} Bereichen
        </p>
        <div className="ml-auto">
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] bg-[var(--brand-ink)] text-white text-sm font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Einladen
          </button>
        </div>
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
                      <table className="w-full" style={{ borderCollapse: "collapse" }}>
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
                              <StaffTableRow user={user} qualMap={qualMap} onEdit={handleEdit} />
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="md:hidden divide-y divide-gray-100">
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
  qualMap: QualMapShape;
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
            className="flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
            style={{ width: 36, height: 36 }}
            aria-label="Profil öffnen"
          >
            <ChevronRight className="w-4 h-4 text-gray-500" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-1.5">{renderQualPills(user, qualMap)}</div>
        <div className="mt-2 space-y-1">
          <div className="flex items-center gap-1.5 text-[13px] text-gray-700">
            <Mail className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
            <span className="truncate">{user.email}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[13px] text-gray-700">
            <Smartphone className="w-3.5 h-3.5 text-gray-500 shrink-0" aria-hidden="true" />
            <span>{user.mobilePhone ?? ""}</span>
          </div>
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
