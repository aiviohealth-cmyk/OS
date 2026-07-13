"use client";

import { Archive, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";

export interface ContextMenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  variant?: "default" | "danger";
  onClick: () => void;
}

interface ContextMenuProps {
  items: ContextMenuItem[];
  side?: "left" | "right";
}

export function ContextMenu({ items, side = "right" }: ContextMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        ref.current &&
        !ref.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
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

  const handleToggle = () => {
    if (!open) {
      const rect = btnRef.current?.getBoundingClientRect();
      if (rect) {
        setMenuPos({
          top: rect.bottom + 4,
          left: side === "right" ? rect.right - 192 : rect.left,
        });
      }
    }
    setOpen((o) => !o);
  };

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Aktionen öffnen"
        className="relative w-8 h-8 flex items-center justify-center rounded-lg bg-transparent hover:bg-[var(--brand-mist)] transition-colors border-0 ring-0 focus:outline-none focus-visible:outline-none before:absolute before:-inset-1.5 before:content-['']"
      >
        <MoreVertical className="w-[18px] h-[18px] text-[var(--brand-ink)]" strokeWidth={2} />
      </button>

      {open &&
        ReactDOM.createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Aktionen"
            className="absolute bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg py-1 z-[9999] animate-in fade-in-0 duration-200"
            style={{
              width: "192px",
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
            }}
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
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                  item.variant === "danger"
                    ? "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                }`}
              >
                <span
                  className={`w-5 h-5 flex items-center justify-center ${
                    item.variant === "danger" ? "text-red-500" : "text-[var(--brand-ink)]"
                  }`}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}

interface OrganigrammContextMenuProps {
  onEdit?: () => void;
  onAddChild?: (childType: "holding" | "mandant" | "teilmandant") => void;
  addableTypes?: string[];
  onArchive?: () => void;
  onDelete?: () => void;
  nodeType?: "holding" | "mandant" | "teilmandant";
}

export function OrganigrammContextMenu({
  onEdit,
  onAddChild,
  addableTypes = [],
  onArchive,
  onDelete,
  nodeType,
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

  if (onAddChild) {
    for (const childType of addableTypes) {
      if (childType === "holding") {
        items.push({
          id: "add-holding",
          label: "+ Holding",
          icon: <Plus className="w-5 h-5" strokeWidth={2} />,
          onClick: () => onAddChild("holding"),
        });
      }
      if (childType === "mandant") {
        items.push({
          id: "add-mandant",
          label: "+ Mandant",
          icon: <Plus className="w-5 h-5" strokeWidth={2} />,
          onClick: () => onAddChild("mandant"),
        });
      }
      if (childType === "teilmandant") {
        items.push({
          id: "add-teilmandant",
          label: "+ Teilmandant",
          icon: <Plus className="w-5 h-5" strokeWidth={2} />,
          onClick: () => onAddChild("teilmandant"),
        });
      }
    }
  }

  if (onArchive && nodeType === "mandant") {
    items.push({
      id: "archive",
      label: "Deaktivieren",
      icon: <Archive className="w-5 h-5" strokeWidth={2} />,
      onClick: onArchive,
    });
  }

  if (onDelete && nodeType === "teilmandant") {
    items.push({
      id: "delete",
      label: "Löschen",
      icon: <Trash2 className="w-5 h-5" strokeWidth={2} />,
      variant: "danger",
      onClick: onDelete,
    });
  }

  return <ContextMenu items={items} side="right" />;
}
