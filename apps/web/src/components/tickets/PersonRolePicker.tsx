"use client";

import type { StaffMember } from "@/lib/types/tickets";
import { Search, Check } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";

interface PersonRolePickerProps {
  open: boolean;
  staff: StaffMember[];
  onSelect: (id: string) => void;
  onClose: () => void;
}

const ROLES = [
  { id: "pdl", label: "PDL", sub: "Pflegedienstleitung" },
  { id: "pfk", label: "PFK", sub: "Pflegefachkraft" },
  { id: "gf", label: "GF", sub: "Geschäftsführung" },
];

export function PersonRolePicker({ open, staff, onSelect, onClose }: PersonRolePickerProps) {
  const [search, setSearch] = useState("");

  if (!open) return null;

  const filteredStaff = staff.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.role.toLowerCase().includes(search.toLowerCase())
  );

  return createPortal(
    <>
      {/* Scrim */}
      <div
        className="fixed inset-0 z-[60] bg-[rgba(10,10,15,.4)]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Popover */}
      <div className="fixed z-[61] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div
          className="w-[340px] bg-white rounded-[12px] shadow-[0_12px_32px_rgba(10,10,15,.16)] p-2"
          role="dialog"
          aria-modal="true"
          aria-label="Person auswählen"
        >
          {/* Search */}
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name oder Rolle suchen"
              className="w-full h-9 pl-8 pr-3 text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] border border-[#D1D5DB] rounded-[6px] focus:outline-none focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
            />
          </div>

          {/* Roles Section */}
          <div className="mb-2">
            <div className="text-[11px] font-bold text-[#9CA3AF] uppercase tracking-[0.14em] px-2 py-1">
              Rollen
            </div>
            {ROLES.map((role) => (
              <button
                key={role.id}
                type="button"
                className="w-full flex items-center gap-3 px-2 h-11 rounded-[6px] hover:bg-[#F5F7FA] transition-colors text-left"
              >
                <div className="w-6 h-6 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[10px] font-medium text-[#374151] shrink-0">
                  {role.id.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-[#0A0A0F]">{role.label}</div>
                  <div className="text-[11px] text-[#6B7280]">{role.sub}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Staff Section */}
          <div>
            <div className="text-[11px] font-bold text-[#9CA3AF] uppercase tracking-[0.14em] px-2 py-1">
              Mitarbeitende
            </div>
            {filteredStaff.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => {
                  onSelect(person.id);
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-2 h-11 rounded-[6px] hover:bg-[#F5F7FA] transition-colors text-left"
              >
                <div className="w-6 h-6 rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[10px] font-medium shrink-0">
                  {person.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-[#0A0A0F]">{person.name}</div>
                  <div className="text-[11px] text-[#6B7280]">{person.role}</div>
                </div>
                <Check className="w-4 h-4 text-[#0A0A0F] shrink-0 opacity-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
