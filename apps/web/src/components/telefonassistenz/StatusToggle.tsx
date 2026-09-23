"use client";

import { useState, useRef, useEffect } from "react";
import type React from "react";
import { Modal } from "@/components/molecules/Modal";
import { Button } from "@/components/atoms/Button";

interface StatusToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function StatusToggle({ checked, onCheckedChange }: StatusToggleProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);

  function handleToggle() {
    if (checked) {
      setShowConfirm(true);
    } else {
      onCheckedChange(true);
    }
  }

  function handleConfirm() {
    onCheckedChange(false);
    setShowConfirm(false);
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        tooltipRef.current &&
        !tooltipRef.current.contains(e.target as Node) &&
        pillRef.current &&
        !pillRef.current.contains(e.target as Node)
      ) {
        setShowTooltip(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isActive = checked;

  return (
    <div className="relative inline-flex items-center">
      <button
        ref={pillRef}
        type="button"
        role="switch"
        aria-checked={isActive}
        onClick={handleToggle}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        onFocus={() => setShowTooltip(true)}
        onBlur={() => setShowTooltip(false)}
        className={`
          inline-flex items-center h-[28px] rounded-[9999px] px-[10px] pl-[6px] gap-[8px]
          border-0 cursor-pointer transition-colors
          focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,0.12)]
          ${isActive ? "bg-[#D1FAE5]" : "bg-[#FEE2E2]"}
        `}
        aria-label={`Telefonassistenz ist ${isActive ? "aktiv" : "gestört"}`}
      >
        {/* Switch */}
        <span
          className={`
            relative inline-flex items-center w-[36px] h-[20px] rounded-[9999px] transition-colors
            ${isActive ? "bg-[#10B981] tablet:bg-[#047857]" : "bg-[#B91C1C]"}
          `}
        >
          <span
            className={`
              absolute top-[2px] left-[2px] w-[16px] h-[16px] rounded-full bg-white
              shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-transform
              ${isActive ? "translate-x-[16px]" : "translate-x-0"}
            `}
          />
        </span>
        {/* Label — F-1: 13/600, F-2: --status-success-fg, F-3: padding 0 10 0 6 */}
        <span
          className={`text-[13px] font-semibold ${isActive ? "text-[var(--status-success-fg)]" : "text-[#991B1B]"}`}
        >
          {isActive ? "Aktiv" : "Gestört"}
        </span>
      </button>

      {/* Tooltip */}
      {showTooltip && (
        <div
          ref={tooltipRef}
          className="
            absolute top-full left-1/2 -translate-x-1/2 mt-[6px] z-50
            px-3 py-1.5 text-[12px] leading-tight whitespace-nowrap
            bg-white border border-[#E5E7EB] rounded shadow-md
            text-[#0A0A0F]
          "
        >
          Ausschalten: Anrufe gehen an die Ausfall-Nummer +49 170 987 65 43
        </div>
      )}

      {/* Confirm Dialog */}
      <Modal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        title="Telefonzentrale pausieren?"
        closeOnBackdrop
        footer={
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="md" onClick={() => setShowConfirm(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" size="md" onClick={handleConfirm}>
              Pausieren
            </Button>
          </div>
        }
      >
        <p className="text-[13px] leading-[1.45] text-[#374151] mt-2">
          Anrufe werden an die Ausfall-Nummer +49 170 987 65 43 weitergeleitet.
        </p>
      </Modal>
    </div>
  );
}
