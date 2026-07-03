"use client";

import type * as React from "react";
import { Edit3, Lock, ChevronDown } from "lucide-react";
import { useState, createContext, useContext, useEffect, useRef } from "react";

interface SectionCardProps {
  title: string;
  icon: React.ReactNode;
  editable?: boolean;
  onEdit?: () => void;
  editing?: boolean;
  onSave?: () => Promise<void>;
  onCancel?: () => void;
  saving?: boolean;
  children: React.ReactNode;
  className?: string;
  accordionId?: string;
}

const AccordionContext = createContext<{
  openId: string | null;
  setOpenId: (id: string | null) => void;
  isMobile: boolean;
  editingSections: Set<string>;
  registerEditing: (id: string) => void;
  unregisterEditing: (id: string) => void;
} | null>(null);

export function AccordionProvider({ children }: { children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [editingSections] = useState<Set<string>>(new Set());
  const editingRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  function registerEditing(id: string) {
    editingRef.current.add(id);
  }

  function unregisterEditing(id: string) {
    editingRef.current.delete(id);
  }

  return (
    <AccordionContext.Provider
      value={{
        openId,
        setOpenId,
        isMobile,
        editingSections,
        registerEditing,
        unregisterEditing,
      }}
    >
      {children}
    </AccordionContext.Provider>
  );
}

function useAccordion(id: string) {
  const ctx = useContext(AccordionContext);
  if (!ctx) return { isMobile: false, isOpen: true, toggle: () => {}, openId: null };
  const { openId, setOpenId, isMobile } = ctx;
  const isOpen = !isMobile || openId === id;
  return {
    isMobile,
    isOpen,
    openId,
    toggle: () => setOpenId(isOpen ? null : id),
  };
}

export function EditToggle({
  editing,
  onEdit,
  onCancel,
  onSave,
  saving,
}: {
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => Promise<void>;
  saving: boolean;
}) {
  if (!editing) {
    return (
      <button
        type="button"
        onClick={onEdit}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[var(--brand-ink)] transition-colors min-h-[44px] min-w-[44px] justify-center px-2 rounded-lg hover:bg-[var(--brand-mist)]"
        aria-label="Bearbeiten"
      >
        <Edit3 className="w-4 h-4" aria-hidden="true" />
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="px-3 py-1.5 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors min-h-[44px] min-w-[44px] disabled:opacity-50"
      >
        Abbrechen
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="px-4 py-1.5 text-sm font-semibold bg-[var(--brand-ink)] text-white rounded-lg hover:bg-[var(--brand-slate)] transition-colors min-h-[44px] min-w-[44px] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2"
      >
        {saving ? "Speichern…" : "Speichern"}
      </button>
    </div>
  );
}

export function SectionCard({
  title,
  icon,
  editable = false,
  onEdit,
  editing = false,
  onSave,
  onCancel,
  saving = false,
  children,
  className = "",
  accordionId,
}: SectionCardProps) {
  const { isMobile, isOpen, toggle } = useAccordion(accordionId || title);

  const headerContent = (
    <div className="flex items-center justify-between w-full">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="text-lg font-semibold text-[var(--brand-ink)]">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        {editable && onEdit && onSave && onCancel && (
          <EditToggle
            editing={editing}
            onEdit={onEdit}
            onCancel={onCancel}
            onSave={onSave}
            saving={saving}
          />
        )}
        {isMobile && (
          <button
            type="button"
            onClick={toggle}
            className="shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--brand-mist)] transition-colors md:hidden"
            aria-label={isOpen ? "Abschnitt schließen" : "Abschnitt öffnen"}
            aria-expanded={isOpen}
          >
            <ChevronDown
              className={`w-5 h-5 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className={`bg-white border border-gray-200 rounded-xl ${className}`}>
      {isMobile ? (
        <button
          type="button"
          onClick={toggle}
          className="w-full px-6 py-4 text-left focus-visible:outline-2 focus-visible:outline-[var(--brand-ink)] focus-visible:outline-offset-2 min-h-[44px]"
          aria-expanded={isOpen}
          aria-controls={`accordion-content-${accordionId || title.replace(/\s+/g, "-").toLowerCase()}`}
        >
          {headerContent}
        </button>
      ) : (
        <div className="px-6 pt-6 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {icon}
              <h2 className="text-lg font-semibold text-[var(--brand-ink)]">{title}</h2>
            </div>
            {editable && onEdit && onSave && onCancel && (
              <EditToggle
                editing={editing}
                onEdit={onEdit}
                onCancel={onCancel}
                onSave={onSave}
                saving={saving}
              />
            )}
          </div>
        </div>
      )}
      {(!isMobile || isOpen) && (
        <div
          id={`accordion-content-${accordionId || title.replace(/\s+/g, "-").toLowerCase()}`}
          className={`${isMobile ? "px-6 pb-6 border-t border-gray-100" : "px-6 pb-6"}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function ReadonlySectionCard({
  title,
  icon,
  children,
  hint,
  className = "",
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  hint: string;
  className?: string;
}) {
  return (
    <div className={`bg-[var(--brand-mist)] border border-gray-200 rounded-xl p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-lg font-semibold text-[var(--brand-ink)]">{title}</h2>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-gray-400">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>Nur Ansicht</span>
        </div>
      </div>
      {children}
      {hint && <p className="mt-4 text-xs text-gray-400 italic">{hint}</p>}
    </div>
  );
}

export function ProfileField({
  label,
  value,
  className = "",
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <span className="block text-xs text-gray-400 mb-0.5">{label}</span>
      <span className="text-sm text-[var(--brand-ink)] font-medium">{value || "—"}</span>
    </div>
  );
}

export function ProfileFormField({
  label,
  htmlFor,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}

export function ProfileMaskedField({
  label,
  value,
  masked,
  onToggle,
  visible,
}: {
  label: string;
  value: string;
  masked: string;
  onToggle: () => void;
  visible: boolean;
}) {
  return (
    <div>
      <span className="block text-xs text-gray-400 mb-0.5">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-sm text-[var(--brand-ink)] font-mono font-medium">
          {visible ? value : masked}
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="text-xs text-[var(--color-info)] hover:underline min-h-[24px]"
        >
          {visible ? "Ausblenden" : "Anzeigen"}
        </button>
      </div>
    </div>
  );
}
