"use client";

import { MoreVertical } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom";

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  variant?: "default" | "danger";
  onClick: () => void;
}

interface TelephoneContextMenuProps {
  items: ContextMenuItem[];
  side?: "left" | "right";
}

export function TelephoneContextMenu({ items, side = "right" }: TelephoneContextMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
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
          left: side === "right" ? rect.right - 200 : rect.left,
        });
      }
    }
    setOpen((o) => !o);
  };

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Aktionen öffnen"
        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
      >
        <MoreVertical className="w-[18px] h-[18px] text-[#0A0A0F]" strokeWidth={2} />
      </button>

      {open &&
        ReactDOM.createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Aktionen"
            className="fixed bg-white rounded-[8px] border border-[#E5E7EB] shadow-[0_4px_12px_rgba(10,10,15,.08)] py-1 z-[9999] animate-in fade-in-0 duration-200"
            style={{
              width: "200px",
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
                className={`
                  w-full flex items-center gap-2.5 h-8 px-[10px] text-[13px] font-medium rounded-[4px] transition-colors mx-1
                  ${item.variant === "danger" ? "text-[#DC2626] hover:bg-[#FEF2F2]" : "text-[#0A0A0F] hover:bg-[#F5F7FA]"}
                `}
                style={{ width: "calc(100% - 8px)" }}
              >
                {item.icon && (
                  <span
                    className={`w-4 h-4 flex items-center justify-center shrink-0 ${
                      item.variant === "danger" ? "text-[#DC2626]" : "text-[#0A0A0F]"
                    }`}
                  >
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
