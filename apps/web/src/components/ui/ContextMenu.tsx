"use client";

import { MoreVertical, Pencil, Plus, Users } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

export interface ContextMenuItem {
  id: "edit" | "add-mandant" | "add-gruppe";
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

interface ContextMenuProps {
  items: ContextMenuItem[];
  side?: "left" | "right";
}

export function ContextMenu({ items, side = "right" }: ContextMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Aktionen öffnen"
        className={`w-11 h-11 flex items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors shadow-md border-2 border-white dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 ${
          side === "left" ? "-left-3" : "-right-3"
        } top-1/2 -translate-y-1/2 absolute z-10`}
      >
        <MoreVertical className="w-6 h-6 text-[#0052CC]" strokeWidth={2} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Aktionen"
          className={`absolute ${
            side === "right" ? "right-0" : "left-0"
          } top-full mt-1 w-48 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg py-1 z-20 animate-in fade-in-0 duration-200`}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              onClick={() => {
                item.onClick();
                setOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="w-5 h-5 flex items-center justify-center text-[#0052CC]">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface OrganigrammContextMenuProps {
  nodeType: "gruppe" | "mandant" | "teilmandant";
  onEdit?: () => void;
  onAddMandant?: () => void;
  onAddGruppe?: () => void;
}

export function OrganigrammContextMenu({
  nodeType,
  onEdit,
  onAddMandant,
  onAddGruppe,
}: OrganigrammContextMenuProps) {
  const items: ContextMenuItem[] = [];

  if (onEdit) {
    items.push({
      id: "edit",
      label: "Bearbeiten",
      icon: <Pencil className="w-5 h-5" strokeWidth={2} />,
      onClick: onEdit,
    });
  }

  if (nodeType === "gruppe" && onAddMandant) {
    items.push({
      id: "add-mandant",
      label: "Mandant hinzufügen",
      icon: <Users className="w-5 h-5" strokeWidth={2} />,
      onClick: onAddMandant,
    });
  }

  if (nodeType === "gruppe" && onAddGruppe) {
    items.push({
      id: "add-gruppe",
      label: "Gruppe hinzufügen",
      icon: <Plus className="w-5 h-5" strokeWidth={2} />,
      onClick: onAddGruppe,
    });
  }

  if (nodeType === "mandant" && onAddMandant) {
    items.push({
      id: "add-mandant",
      label: "Teilmandant hinzufügen",
      icon: <Users className="w-5 h-5" strokeWidth={2} />,
      onClick: onAddMandant,
    });
  }

  return <ContextMenu items={items} side="right" />;
}
