"use client";

import InviteStaffModal from "@/components/mitarbeitende/InviteStaffModal";
import { EditUserModal } from "@/components/nutzerverwaltung/EditUserModal";
import { GenerateResetCodeModal } from "@/components/nutzerverwaltung/GenerateResetCodeModal";
import { type User, getUsers, updateUserRoles } from "@/lib/api/users";
import {
  Users,
  Search,
  AlertTriangle,
  MoreVertical,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Calendar,
  Shield,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { Modal } from "../molecules/Modal";
import { EmptyState } from "../ui/EmptyState";
import { StatusPill } from "../ui/StatusPill";

interface StaffListProps {
  onStaffSelect?: (staffId: string) => void;
}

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

const ROLE_LABELS: Record<string, string> = {
  admin: "GF (Admin)",
  coordinator: "PDL (Koordinator)",
  caregiver: "Pflegefachkraft",
  pflegehilfe: "Pflegehilfskraft",
  billing: "Verwaltung",
  readonly: "Nur lesen",
};

const getRoleBadgeColor = (role: string) => {
  switch (role) {
    case "admin":
      return "bg-[var(--q-fachkraft)] text-white";
    case "coordinator":
      return "bg-[var(--q-betreuung)] text-white";
    case "caregiver":
      return "bg-green-600 text-white";
    case "pflegehilfe":
      return "bg-gray-500 text-white";
    case "billing":
      return "bg-[var(--q-verwaltung)] text-white";
    default:
      return "bg-gray-400 text-white";
  }
};

const getRoleShortLabel = (role: string) => {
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
};

interface ProfileCardProps {
  user: User;
  onEdit: (user: User) => void;
  onResetCode: (userId: string, userName: string) => void;
}

const ProfileCard: React.FC<ProfileCardProps> = ({ user, onEdit, onResetCode }) => {
  const roleLabel = ROLE_LABELS[user.role] || user.role;
  const roleShort = getRoleShortLabel(user.role);

  const getStatusColor = () => {
    if (!user.status || user.status === "active") return "bg-green-500";
    if (user.status === "inactive") return "bg-gray-400";
    if (user.status === "on_leave") return "bg-amber-500";
    return "bg-gray-400";
  };

  const getInitials = () => {
    return `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase();
  };

  const getScopeLabel = () => {
    if (user.scopeLevel === "tenant") return "Alle Standorte";
    if (user.scopeLevel === "sub_tenant") return "Einzelner Standort";
    if (user.scopeLevel === "group") return "Gruppe";
    return user.scopeLevel || "-";
  };

  return (
    <div className="group relative bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow">
      {/* Status indicator */}
      <div className={`absolute top-3 right-3 w-3 h-3 rounded-full ${getStatusColor()} ring-2 ring-white dark:ring-gray-800`} />

      {/* Header with role badge */}
      <div className="relative bg-gradient-to-br from-[var(--brand-mist)] to-white dark:from-gray-700 dark:to-gray-800 p-4 pb-2">
        {/* Role badge - prominently displayed */}
        <div className="absolute top-3 left-3">
          <div
            className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold ${getRoleBadgeColor(user.role)}`}
            title={roleLabel}
          >
            {roleShort}
          </div>
        </div>

        {/* Avatar */}
        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[var(--brand-ink)] to-[var(--brand-slate)] flex items-center justify-center text-white text-2xl font-bold shadow-md">
          {getInitials()}
        </div>

        {/* Name */}
        <h3 className="text-h3 font-semibold text-center mt-3 text-[var(--brand-ink)] dark:text-white truncate">
          {user.firstName} {user.lastName}
        </h3>
        <p className="text-body text-gray-600 dark:text-gray-400 text-center text-sm truncate">
          {roleLabel}
        </p>
      </div>

      {/* Content */}
      <CardContent className="p-4 space-y-3">
        {/* Email */}
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Mail className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{user.email}</span>
        </div>

        {/* Phone */}
        {user.phone && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Phone className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{user.phone}</span>
          </div>
        )}

        {/* Address */}
        {(user.street || user.city) && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">
              {[user.street, user.city].filter(Boolean).join(", ")}
            </span>
          </div>
        )}

        {/* Employment type */}
        {user.employmentType && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Briefcase className="w-4 h-4 flex-shrink-0" />
            <span className="capitalize">{user.employmentType.replace("_", " ")}</span>
          </div>
        )}

        {/* Start date */}
        {user.startDate && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Calendar className="w-4 h-4 flex-shrink-0" />
            <span>Seit {new Date(user.startDate).toLocaleDateString("de-DE")}</span>
          </div>
        )}

        {/* Scope level - prominently displayed */}
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Shield className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium">{getScopeLabel()}</span>
        </div>

        {/* Languages */}
        {user.languages && user.languages.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-2">
            {user.languages.slice(0, 3).map((lang) => {
              const langLabel =
                LANGUAGES.find((l) => l.value === lang)?.label || lang;
              return (
                <span
                  key={lang}
                  className="inline-block px-2 py-0.5 text-xs bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 rounded"
                >
                  {langLabel}
                </span>
              );
            })}
            {user.languages.length > 3 && (
              <span className="text-xs text-gray-500">+{user.languages.length - 3}</span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            onClick={() => onEdit(user)}
          >
            Bearbeiten
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onResetCode(user.id, `${user.firstName} ${user.lastName}`)}
            aria-label="Reset-Code generieren"
          >
            Reset
          </Button>
        </div>
      </CardContent>
    </div>
  );
};

  const getInitials = () => {
    return `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase();
  };

  return (
    <div className="group relative bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow">
      {/* Status indicator */}
      <div
        className={`absolute top-3 right-3 w-3 h-3 rounded-full ${getStatusColor()} ring-2 ring-white dark:ring-gray-800`}
      />

      {/* Header with role badge */}
      <div className="relative bg-gradient-to-br from-[var(--brand-mist)] to-white dark:from-gray-700 dark:to-gray-800 p-4 pb-2">
        <div className="flex items-start justify-between mb-3">
          <div
            className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold ${getRoleBadgeColor(user.role)}`}
          >
            {roleShort}
          </div>
          <button
            type="button"
            onClick={() => onEdit(user)}
            className="text-gray-400 hover:text-[var(--brand-ink)] dark:hover:text-gray-300 transition-colors p-1"
            aria-label="Bearbeiten"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar */}
        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[var(--brand-ink)] to-[var(--brand-slate)] flex items-center justify-center text-white text-2xl font-bold shadow-md">
          {getInitials()}
        </div>

        {/* Name */}
        <h3 className="text-h3 font-semibold text-center mt-3 text-[var(--brand-ink)] dark:text-white truncate">
          {user.firstName} {user.lastName}
        </h3>
        <p className="text-body text-gray-600 dark:text-gray-400 text-center text-sm truncate">
          {roleLabel}
        </p>
      </div>

      {/* Content */}
      <CardContent className="p-4 space-y-3">
        {/* Email */}
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Mail className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{user.email}</span>
        </div>

        {/* Phone */}
        {user.phone && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Phone className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{user.phone}</span>
          </div>
        )}

        {/* Address */}
        {(user.street || user.city) && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{[user.street, user.city].filter(Boolean).join(", ")}</span>
          </div>
        )}

        {/* Employment type */}
        {user.employmentType && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Briefcase className="w-4 h-4 flex-shrink-0" />
            <span className="capitalize">{user.employmentType.replace("_", " ")}</span>
          </div>
        )}

        {/* Start date */}
        {user.startDate && (
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Calendar className="w-4 h-4 flex-shrink-0" />
            <span>Seit {new Date(user.startDate).toLocaleDateString("de-DE")}</span>
          </div>
        )}

        {/* Scope level */}
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <Shield className="w-4 h-4 flex-shrink-0" />
          <span className="capitalize">
            {user.scopeLevel === "tenant"
              ? "Alle Standorte"
              : user.scopeLevel === "sub_tenant"
                ? "Einzelner Standort"
                : "Gruppe"}
          </span>
        </div>

        {/* Languages */}
        {user.languages && user.languages.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-2">
            {user.languages.slice(0, 3).map((lang) => {
              const langLabel = LANGUAGES.find((l) => l.value === lang)?.label || lang;
              return (
                <span
                  key={lang}
                  className="inline-block px-2 py-0.5 text-xs bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 rounded"
                >
                  {langLabel}
                </span>
              );
            })}
            {user.languages.length > 3 && (
              <span className="text-xs text-gray-500">+{user.languages.length - 3}</span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => onEdit(user)}>
            Bearbeiten
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onResetCode(user.id, `${user.firstName} ${user.lastName}`)}
          >
            Reset
          </Button>
        </div>
      </CardContent>
    </div>
  );
};

const StaffListImpl: React.FC<StaffListProps> = ({ onStaffSelect }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitedEmails, setInvitedEmails] = useState<string[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resetCodeUserId, setResetCodeUserId] = useState<string | null>(null);
  const [resetCodeUserName, setResetCodeUserName] = useState("");

  useEffect(() => {
    const loadUsers = async () => {
      setIsLoading(true);
      try {
        const data = await getUsers();
        setUsers(data);
      } catch (err) {
        console.error("Failed to load users:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadUsers();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers(users);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = users.filter(
      (user) =>
        user.firstName.toLowerCase().includes(query) ||
        user.lastName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.primaryQualification?.toLowerCase().includes(query)
    );
    setFilteredUsers(filtered);
  }, [searchQuery, users]);

  function handleInvited(email: string) {
    setInvitedEmails((prev) => [...prev, email]);
  }

  const handleUserUpdated = (updatedUser: User) => {
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
  };

  const handleResetCode = (userId: string, userName: string) => {
    setResetCodeUserId(userId);
    setResetCodeUserName(userName);
  };

  const closeResetCodeModal = () => {
    setResetCodeUserId(null);
    setResetCodeUserName("");
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      {inviteOpen && (
        <InviteStaffModal onClose={() => setInviteOpen(false)} onInvited={handleInvited} />
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <EditUserModal
          isOpen={true}
          onClose={() => setEditingUser(null)}
          user={editingUser}
          onUpdated={handleUserUpdated}
          isAdmin={true}
        />
      )}

      {/* Reset Code Modal */}
      {resetCodeUserId && (
        <GenerateResetCodeModal
          isOpen={true}
          onClose={closeResetCodeModal}
          userId={resetCodeUserId}
          userName={resetCodeUserName}
        />
      )}

      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-h2 font-bold">Mitarbeitende</h1>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] bg-[var(--brand-ink)] text-white text-sm font-medium rounded-lg hover:bg-[var(--brand-slate)] active:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
            </svg>
            Einladen
          </button>
        </div>

        {/* Search */}
        <Input
          id="staff-search"
          type="text"
          placeholder="Nach Name oder Qualifikation suchen..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="mb-2 min-h-[44px]"
        />
      </div>

      {/* Content */}
      <div className="px-4 py-4">
        {/* Pending invites banner */}
        {invitedEmails.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800 mb-4">
            <strong>
              {invitedEmails.length} Einladung
              {invitedEmails.length > 1 ? "en" : ""} ausstehend
            </strong>{" "}
            – E-Mail-Zustellung nach DNS-Konfiguration.
          </div>
        )}

        {/* Count */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-caption text-gray-600 dark:text-gray-400">
            {filteredUsers.length} von {users.length} Mitarbeitende
          </p>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-body text-gray-600 dark:text-gray-400">Wird geladen...</p>
          </div>
        ) : filteredUsers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredUsers.map((user) => (
              <ProfileCard
                key={user.id}
                user={user}
                onEdit={setEditingUser}
                onResetCode={handleResetCode}
              />
            ))}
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
                ? {
                    label: "Filter zurücksetzen",
                    onClick: () => setSearchQuery(""),
                  }
                : {
                    label: "Mitarbeitende einladen",
                    onClick: () => setInviteOpen(true),
                  }
            }
            emptyStateType={searchQuery ? "filtered-empty" : "first-use"}
            filterPills={searchQuery ? [`Suche: "${searchQuery}"`] : []}
          />
        )}
      </div>
    </div>
  );
};

StaffListImpl.displayName = "StaffList";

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

const StaffListWithErrorBoundary: React.FC<StaffListProps> = (props) => (
  <StaffListErrorBoundary>
    <StaffListImpl {...props} />
  </StaffListErrorBoundary>
);

export { StaffListWithErrorBoundary as StaffList };
