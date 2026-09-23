"use client";

import { useState, useCallback, useEffect } from "react";
import {
  Ticket,
  Users,
  X,
  Plus,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  AlertTriangle,
  MoreHorizontal,
  Check,
  Sparkles,
  Phone,
  Pencil,
  LayoutGrid,
  BookOpen,
  Settings,
  Lock,
} from "lucide-react";
import { PageContainer } from "@/components/ui/PageContainer";
import { StatusToggle } from "@/components/telefonassistenz/StatusToggle";
import { SubNav } from "@/components/telefonassistenz/SubNav";
import { AlertBanner } from "@/components/telefonassistenz/AlertBanner";
import { TelephoneEmptyState } from "@/components/telefonassistenz/TelephoneEmptyState";
import {
  TelephoneToastContainer,
  showTelephoneToast,
} from "@/components/telefonassistenz/TelephoneToast";
import { AiCard } from "@/components/telefonassistenz/AiCard";
import { EinrichtungsStepper } from "@/components/telefonassistenz/EinrichtungsStepper";
import { BilanzPanel } from "@/components/telefonassistenz/BilanzPanel";
import { OffeneTickets } from "@/components/telefonassistenz/OffeneTickets";
import { Aktivitaetslog } from "@/components/telefonassistenz/Aktivitaetslog";
import { ContactsList } from "@/components/telefonassistenz/ContactsList";
import { ContactCreateModal } from "@/components/telefonassistenz/ContactCreateModal";
import { ContactDetailsModal } from "@/components/telefonassistenz/ContactDetailsModal";
import { MOCK_CONTACTS } from "@/components/telefonassistenz/contacts-mock-data";
import type { SubNavSegment } from "@/components/telefonassistenz/SubNav";
import type { Contact } from "@/components/telefonassistenz/contacts-types";
import { useAuth } from "@/hooks/useAuth";
import { resolveRoleShortcode } from "@/components/ui/RechteprofilBadge";
import { toast } from "@/components/ui/Toaster";
import { TerminartModal } from "../../einstellungen/TerminartModal";
import { GruppenkalenderModal } from "../../einstellungen/GruppenkalenderModal";
import { AusfallNummerDialog } from "../../einstellungen/AusfallNummerDialog";
import { EskalationsstufeDialog } from "../../einstellungen/EskalationsstufeDialog";

// ─── Einstellungen helpers ──────────────────────────────────────

type RailSection =
  | "identitaet"
  | "wissen"
  | "telefonie"
  | "notfall"
  | "rueckrufe"
  | "datenschutz"
  | "identitaetspruefung"
  | "ticket-regeln"
  | "gespraechsverhalten";

const RAIL_ITEMS: { id: RailSection; label: string }[] = [
  { id: "identitaet", label: "Identität" },
  { id: "wissen", label: "Wissen & Anweisungen" },
  { id: "telefonie", label: "Telefonie" },
  { id: "notfall", label: "Notfall & Eskalation" },
  { id: "rueckrufe", label: "Rückrufe" },
  { id: "datenschutz", label: "Aufzeichnung & Datenschutz" },
  { id: "identitaetspruefung", label: "Identitätsprüfung" },
  { id: "ticket-regeln", label: "Ticket-Regeln" },
  { id: "gespraechsverhalten", label: "Gesprächsverhalten" },
];

function RailNavItem({
  id,
  label,
  active,
  onSelect,
}: { id: RailSection; label: string; active: boolean; onSelect: (id: RailSection) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      className="w-full flex items-center h-9 px-3 rounded-md text-[13px] font-medium transition-colors text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
      style={{
        background: active ? "var(--brand-mist)" : "transparent",
        color: active ? "var(--brand-ink)" : "var(--gray-700)",
      }}
    >
      {label}
    </button>
  );
}

function ColorDot({ color }: { color: string }) {
  return (
    <span className="inline-block w-2 h-2 rounded-full flex-none" style={{ background: color }} />
  );
}

function StatusPill({ label, tone }: { label: string; tone: "success" | "neutral" }) {
  const bg = tone === "success" ? "#D1FAE5" : "#F3F4F6";
  const text = tone === "success" ? "#065F46" : "#4B5563";
  return (
    <span
      className="inline-flex items-center h-[22px] px-2 rounded-full text-[11px] font-semibold whitespace-nowrap"
      style={{ background: bg, color: text }}
    >
      {label.charAt(0).toUpperCase() + label.slice(1).toLowerCase()}
    </span>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  id,
}: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)] focus-visible:ring-offset-2 rounded-full"
        style={{
          position: "relative",
          display: "inline-flex",
          flexShrink: 0,
          width: "36px",
          height: "20px",
          borderRadius: "9999px",
          border: "none",
          cursor: "pointer",
          background: checked ? "var(--toggle-track-on)" : "var(--toggle-track-off)",
          transition: "background-color 200ms",
        }}
      >
        <span
          style={{
            display: "block",
            position: "absolute",
            top: "2px",
            left: "2px",
            width: "16px",
            height: "16px",
            borderRadius: "9999px",
            background: "var(--toggle-thumb)",
            boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
            transform: checked ? "translateX(16px)" : "translateX(0)",
            transition: "transform 200ms",
          }}
        />
      </button>
      {label && (
        <span className="text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
          {label}
        </span>
      )}
    </div>
  );
}

function SelectField({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full h-9 max-md:h-11 rounded-md border px-3 text-[13px] outline-none appearance-none bg-white focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
      style={{
        borderColor: "var(--gray-300)",
        color: "var(--brand-ink)",
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%236B7280' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 10px center",
        paddingRight: "28px",
      }}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function InputField({
  value,
  onChange,
  placeholder,
  className,
  type = "text",
  maxLength,
  prefix,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  type?: string;
  maxLength?: number;
  prefix?: string;
  id?: string;
}) {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <div className="relative">
      {prefix && (
        <span
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px]"
          style={{ color: "var(--gray-500)" }}
        >
          {prefix}
        </span>
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => {
          if (maxLength && e.target.value.length > maxLength) return;
          onChange(e.target.value);
        }}
        placeholder={placeholder}
        className={`w-full rounded-md border px-3 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)] ${className ?? ""}`}
        style={{
          height: isMobile ? "44px" : "36px",
          borderColor: "var(--gray-300)",
          color: "var(--brand-ink)",
          paddingLeft: prefix ? "36px" : "10px",
        }}
      />
    </div>
  );
}

function NumberField({
  value,
  onChange,
  min,
  max,
  className,
  id,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  className?: string;
  id?: string;
}) {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <input
      id={id}
      type="number"
      value={value}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (max !== undefined && v > max) return;
        if (min !== undefined && v < min) return;
        onChange(v);
      }}
      className={`w-24 h-9 max-md:h-11 rounded-md border px-3 text-[13px] tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)] ${className ?? ""}`}
      style={{
        borderColor: "var(--gray-300)",
        color: "var(--brand-ink)",
      }}
    />
  );
}

function TextareaField({
  value,
  onChange,
  placeholder,
  maxLength,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  id?: string;
}) {
  return (
    <div>
      <textarea
        id={id}
        value={value}
        onChange={(e) => {
          if (maxLength && e.target.value.length > maxLength) return;
          onChange(e.target.value);
        }}
        placeholder={placeholder}
        className="w-full rounded-md border px-3 py-2 text-[13px] outline-none resize-y min-h-[80px] focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ borderColor: "var(--gray-300)", color: "var(--brand-ink)", borderRadius: "6px" }}
      />
      {maxLength && (
        <p className="text-[12px] font-medium mt-1 text-right" style={{ color: "var(--gray-500)" }}>
          {value.length} / {maxLength} Zeichen
        </p>
      )}
    </div>
  );
}

function InfoBox({
  icon,
  title,
  children,
}: { icon?: React.ReactNode; title?: string; children: React.ReactNode }) {
  return (
    <div
      className="rounded-[10px] p-4"
      style={{ background: "var(--gray-50)", border: "1px solid var(--gray-200)" }}
    >
      {icon && (
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-none" style={{ color: "var(--brand-ink)" }}>
            {icon}
          </span>
          <div>
            {title && (
              <p className="text-[13px] font-semibold mb-1" style={{ color: "var(--gray-700)" }}>
                {title}
              </p>
            )}
            <div className="text-[12px] leading-[1.45]" style={{ color: "var(--gray-500)" }}>
              {children}
            </div>
          </div>
        </div>
      )}
      {!icon && (
        <div className="text-[12px] leading-[1.45]" style={{ color: "var(--gray-500)" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      className="bg-white rounded-[10px] border"
      style={{ borderColor: "var(--gray-200)", boxShadow: "var(--elev-1)" }}
    >
      <div className="px-5 py-3 border-b" style={{ borderColor: "var(--gray-200)" }}>
        <h2 className="text-[16px] font-semibold" style={{ color: "var(--brand-ink)" }}>
          {title}
        </h2>
      </div>
      <div className="px-5 py-4 space-y-4">{children}</div>
    </div>
  );
}

function FormField({
  label,
  helper,
  children,
  htmlFor,
}: { label: string; helper?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <div>
        {htmlFor ? (
          <label
            htmlFor={htmlFor}
            className="block text-[13px] font-medium"
            style={{ color: "var(--gray-700)" }}
          >
            {label}
          </label>
        ) : (
          <span className="block text-[13px] font-medium" style={{ color: "var(--gray-700)" }}>
            {label}
          </span>
        )}
        {helper && (
          <p className="text-[12px] mt-0.5" style={{ color: "var(--gray-500)" }}>
            {helper}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

function Divider() {
  return <div className="w-full h-px" style={{ background: "var(--gray-100)" }} />;
}

function KontextMenu({ items }: { items: { label: string; onClick: () => void }[] }) {
  return (
    <div
      className="w-[200px] bg-white border rounded-lg py-1"
      style={{
        borderColor: "var(--gray-200)",
        boxShadow: "0 4px 12px rgba(10,10,15,.08)",
        borderRadius: "8px",
      }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          className="w-full text-left h-8 max-md:min-h-[44px] px-3 text-[13px] font-medium hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{ color: "var(--gray-700)" }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

const DEFAULT_FORM = {
  name: "Mira",
  stimme: "mira",
  sprache: "de",
  begruessung: "",
  fachbegriffe: "",
  anweisungen: "",
  pflegedienstNum: "+49 221 12345-0",
  kiAgentNum: "+49 221 12345-99",
  ausfallNum: "+49 221 12345-0",
  notfallAnsage: "",
  notfallWartezeit: "30",
  notfallKanal: "anruf",
  eskalationNummern: ["+49 221 12345-10", "+49 221 12345-11"],
  rueckrufVersuche: 3,
  rueckrufAbstand: "10",
  rueckrufZeitVon: "8",
  rueckrufZeitBis: "18",
  ansageBeginn: "",
  aufbewahrung: "90",
  idKontaktTyp: [
    {
      typ: "Anrufer:in mit Klarnamen",
      prüfung: "Geburtsdatum + Kassen-Nr.",
      verfahren: "KI-Mira mit Rückfrage",
    },
    {
      typ: "Anrufer:in ohne Klarnamen",
      prüfung: "Individuelles Kennwort",
      verfahren: "KI-Mira mit Rückfrage",
    },
    {
      typ: "Anonyme:r Anrufer:in",
      prüfung: "Keine Prüfung möglich",
      verfahren: "Blockieren oder Weiterleitung an Team",
    },
  ],
  ticketGelbAb: 24,
  ticketRotAb: 48,
  ticketKategorien: [
    {
      name: "Rezeptanfrage",
      beschreibung: "Anfragen zu neuen oder bestehenden Rezepten",
      anzahl: 12,
      farbe: "#3B82F6",
    },
    {
      name: "Terminänderung",
      beschreibung: "Verschiebung oder Absage von Terminen",
      anzahl: 8,
      farbe: "#10B981",
    },
    {
      name: "Verordnungsfragen",
      beschreibung: "Fragen zu ärztlichen Verordnungen",
      anzahl: 5,
      farbe: "#F59E0B",
    },
  ],
  umgebungsgeraeusche: "none",
  maxAnrufDauer: 30,
  maxWartezeit: 5,
};

type FormData = typeof DEFAULT_FORM;

function EinstellungenContent() {
  const [activeSection, setActiveSection] = useState<RailSection>("identitaet");
  const [form, setForm] = useState<FormData>(DEFAULT_FORM);
  const [initialForm, setInitialForm] = useState<FormData>(DEFAULT_FORM);
  const [isDirty, setIsDirty] = useState(false);
  const [showTerminartModal, setShowTerminartModal] = useState(false);
  const [showGruppenkalenderModal, setShowGruppenkalenderModal] = useState(false);
  const [showAusfallDialog, setShowAusfallDialog] = useState(false);
  const [showEskalationDialogIndex, setShowEskalationDialogIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [expandedAccordion, setExpandedAccordion] = useState<RailSection | null>("identitaet");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showSavedCheckmark, setShowSavedCheckmark] = useState(false);

  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < 768);
      setIsTablet(window.innerWidth >= 768 && window.innerWidth < 1024);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const updateField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  useEffect(() => {
    setIsDirty(JSON.stringify(form) !== JSON.stringify(initialForm));
  }, [form, initialForm]);

  const handleSave = useCallback(() => {
    setInitialForm({ ...form });
    setShowSavedCheckmark(true);
    setTimeout(() => {
      setShowSavedCheckmark(false);
      setIsDirty(false);
    }, 1200);
    setTimeout(() => toast.success("Einstellungen gespeichert."), 1400);
  }, [form]);

  const handleDiscard = useCallback(() => {
    setForm({ ...initialForm });
    setIsDirty(false);
  }, [initialForm]);

  const scrollToSection = useCallback(
    (id: RailSection) => {
      setActiveSection(id);
      if (isMobile || isTablet) {
        setExpandedAccordion(id);
      }
      const el = document.getElementById(`section-${id}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [isMobile, isTablet]
  );

  const renderRail = () => (
    <nav className="w-[240px] flex-none sticky top-[80px] self-start space-y-0.5 max-lg:hidden">
      {RAIL_ITEMS.map((item) => (
        <RailNavItem
          key={item.id}
          id={item.id}
          label={item.label}
          active={activeSection === item.id}
          onSelect={scrollToSection}
        />
      ))}
    </nav>
  );

  const renderAccordion = () => (
    <div className="space-y-2 lg:hidden">
      <div className="space-y-1">
        {RAIL_ITEMS.map((item) => {
          const isExpanded = expandedAccordion === item.id;
          return (
            <div
              key={item.id}
              className="rounded-[10px] border overflow-hidden"
              style={{ borderColor: "var(--gray-200)" }}
            >
              <button
                type="button"
                onClick={() => {
                  setExpandedAccordion(isExpanded ? null : item.id);
                  scrollToSection(item.id);
                }}
                className="w-full flex items-center justify-between h-11 px-4 text-[14px] font-medium text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
                style={{
                  background: isExpanded ? "var(--brand-mist)" : "transparent",
                  color: "var(--brand-ink)",
                }}
              >
                {item.label}
                <ChevronDown
                  size={16}
                  className="transition-transform duration-200"
                  style={{
                    color: "var(--gray-400)",
                    transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderIdentitaet = () => (
    <SectionCard title="Identität">
      <FormField label="Name" htmlFor="ident-name">
        <InputField
          id="ident-name"
          value={form.name}
          onChange={(v) => updateField("name", v)}
          placeholder="z. B. Mira"
        />
      </FormField>
      <FormField label="Stimme">
        <SelectField
          value={form.stimme}
          onChange={(v) => updateField("stimme", v)}
          options={[
            { value: "mira", label: "Mira – weiblich, warm" },
            { value: "lena", label: "Lena – weiblich, klar" },
            { value: "jonas", label: "Jonas – männlich, ruhig" },
            { value: "paul", label: "Paul – männlich, freundlich" },
          ]}
        />
      </FormField>
      <FormField label="Sprache">
        <SelectField
          value={form.sprache}
          onChange={(v) => updateField("sprache", v)}
          options={[
            { value: "de", label: "Deutsch" },
            { value: "de-ch", label: "Deutsch (Schweiz)" },
            { value: "en", label: "Englisch" },
            { value: "tr", label: "Türkisch" },
            { value: "ru", label: "Russisch" },
            { value: "pl", label: "Polnisch" },
          ]}
        />
      </FormField>
      <FormField
        label="Begrüßung"
        helper="Anrufer:innen werden gesiezt"
        htmlFor="ident-begruessung"
      >
        <TextareaField
          id="ident-begruessung"
          value={form.begruessung}
          onChange={(v) => updateField("begruessung", v)}
          placeholder="Guten Tag, Sie sprechen mit Mira, der KI-Assistentin der Pflege daheim GmbH. Wie kann ich Ihnen helfen?"
          maxLength={300}
        />
      </FormField>
    </SectionCard>
  );

  const renderWissen = () => (
    <SectionCard title="Wissen & Anweisungen">
      <FormField
        label="Fachbegriffe"
        helper="Kommagetrennt · werden bevorzugt erkannt und korrekt geschrieben"
        htmlFor="wissen-fachbegriffe"
      >
        <TextareaField
          id="wissen-fachbegriffe"
          value={form.fachbegriffe}
          onChange={(v) => updateField("fachbegriffe", v)}
          placeholder="DGVS, SGB XI, Entlassmanagement, BKGG"
        />
      </FormField>
      <FormField label="Zusätzliche Anweisungen" htmlFor="wissen-anweisungen">
        <TextareaField
          id="wissen-anweisungen"
          value={form.anweisungen}
          onChange={(v) => updateField("anweisungen", v)}
          placeholder="z. B. Bei Rezeptfragen immer nach dem ausstellenden Arzt fragen"
        />
      </FormField>
    </SectionCard>
  );

  const renderTelefonie = () => (
    <SectionCard title="Telefonie">
      <FormField label="Nummer Pflegedienst">
        <div className="flex items-center gap-2">
          <Phone size={14} style={{ color: "var(--gray-500)" }} />
          <p className="text-[13px] py-1.5" style={{ color: "var(--brand-ink)" }}>
            {form.pflegedienstNum}
          </p>
        </div>
      </FormField>
      <FormField label="Nummer KI-Agent">
        <div className="flex items-center gap-2">
          <p className="text-[13px] py-1.5" style={{ color: "var(--gray-500)" }}>
            {form.kiAgentNum}
          </p>
          <Lock size={14} style={{ color: "var(--gray-400)" }} />
        </div>
      </FormField>
      <FormField
        label="Ausfall-Nummer"
        helper="Übernimmt Anrufe bei leerem Guthaben oder technischer Störung"
      >
        <div className="grid grid-cols-[140px_1fr] gap-4 items-start">
          <div className="flex items-center gap-3">
            <p className="text-[13px] py-1.5" style={{ color: "var(--brand-ink)" }}>
              {form.ausfallNum}
            </p>
            <p className="text-[13px] py-1.5" style={{ color: "var(--gray-500)" }}>
              · Michael Wagner
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAusfallDialog(true)}
            className="inline-flex items-center gap-1.5 h-9 rounded-md px-3 text-[13px] font-medium border transition-colors hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{
              borderColor: "var(--gray-300)",
              color: "var(--gray-700)",
              width: "fit-content",
            }}
          >
            <Pencil size={14} /> Ändern
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 h-9 max-md:min-h-[44px] rounded-md px-3 text-[13px] font-medium border transition-colors hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{
              borderColor: "var(--gray-300)",
              color: "var(--gray-700)",
              width: "fit-content",
            }}
          >
            <Plus size={14} /> Mitarbeiter:in
          </button>
        </div>
        <p className="text-[12px] mt-1" style={{ color: "var(--gray-500)" }}>
          Standard: Rufnummer des ersten Users. Stellen Sie sicher, dass diese Nummer rund um die
          Uhr erreichbar ist.
        </p>
      </FormField>
    </SectionCard>
  );

  const renderNotfall = () => (
    <SectionCard title="Notfall & Eskalation">
      <FormField label="Ansage bei Notfall" htmlFor="notfall-ansage">
        <TextareaField
          id="notfall-ansage"
          value={form.notfallAnsage}
          onChange={(v) => updateField("notfallAnsage", v)}
          placeholder="Bitte bleiben Sie am Apparat, ich verbinde Sie mit einem Teammitglied."
        />
      </FormField>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Wartezeit je Stufe">
          <SelectField
            value={form.notfallWartezeit}
            onChange={(v) => updateField("notfallWartezeit", v)}
            options={[
              { value: "15", label: "15 Sekunden" },
              { value: "30", label: "30 Sekunden" },
              { value: "60", label: "60 Sekunden" },
              { value: "120", label: "2 Minuten" },
            ]}
          />
        </FormField>
        <FormField label="Kanal parallel zum Anruf">
          <SelectField
            value={form.notfallKanal}
            onChange={(v) => updateField("notfallKanal", v)}
            options={[
              { value: "anruf", label: "Telefonanruf" },
              { value: "sms", label: "SMS" },
              { value: "email", label: "E-Mail" },
            ]}
          />
        </FormField>
      </div>
      <FormField label="Eskalationskette" helper="Notfallnummern in der angegebenen Reihenfolge">
        <div className="space-y-2">
          {form.eskalationNummern.map((num, i) => (
            <div key={`esk-${i}-${num}`} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEskalationDialogIndex(i)}
                className="flex items-center gap-2 flex-1 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)] rounded-md"
              >
                <span className="text-[12px] font-medium w-16" style={{ color: "var(--gray-500)" }}>
                  Stufe {i + 1}
                </span>
                <span className="text-[13px] py-1.5" style={{ color: "var(--brand-ink)" }}>
                  {num}
                </span>
                <ChevronRight size={14} style={{ color: "var(--gray-400)" }} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const updated = form.eskalationNummern.filter((_, idx) => idx !== i);
                  updateField("eskalationNummern", updated);
                }}
                className="w-9 h-9 max-md:min-h-[44px] max-md:min-w-[44px] flex items-center justify-center rounded-md hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
                style={{ color: "var(--gray-400)" }}
                aria-label="Aktionen"
              >
                <MoreHorizontal size={16} />
              </button>
            </div>
          ))}
        </div>
      </FormField>
    </SectionCard>
  );

  const renderRueckrufe = () => (
    <SectionCard title="Rückrufe">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Versuche" htmlFor="rueckruf-versuche">
          <NumberField
            id="rueckruf-versuche"
            value={form.rueckrufVersuche}
            onChange={(v) => updateField("rueckrufVersuche", v)}
            min={1}
            max={10}
          />
        </FormField>
        <FormField label="Abstand">
          <SelectField
            value={form.rueckrufAbstand}
            onChange={(v) => updateField("rueckrufAbstand", v)}
            options={[
              { value: "5", label: "5 Minuten" },
              { value: "10", label: "10 Minuten" },
              { value: "15", label: "15 Minuten" },
              { value: "30", label: "30 Minuten" },
              { value: "60", label: "1 Stunde" },
            ]}
          />
        </FormField>
      </div>
      <div className="grid grid-cols-[96px_140px] gap-2 items-end">
        <FormField label="Zeitfenster von" htmlFor="rueckruf-zeit-von">
          <NumberField
            id="rueckruf-zeit-von"
            value={Number(form.rueckrufZeitVon)}
            onChange={(v) => updateField("rueckrufZeitVon", String(v))}
            min={0}
            max={23}
          />
        </FormField>
        <FormField label="bis" htmlFor="rueckruf-zeit-bis">
          <NumberField
            id="rueckruf-zeit-bis"
            value={Number(form.rueckrufZeitBis)}
            onChange={(v) => updateField("rueckrufZeitBis", String(v))}
            min={0}
            max={23}
          />
        </FormField>
      </div>
      <p className="text-[12px]" style={{ color: "var(--gray-500)" }}>
        Danach Übergabe an Mitarbeiter:in
      </p>
    </SectionCard>
  );

  const renderDatenschutz = () => (
    <SectionCard title="Aufzeichnung & Datenschutz">
      <FormField
        label="Ansage zu Beginn"
        helper="Pflichtinhalt: KI-Hinweis und Aufzeichnung"
        htmlFor="datenschutz-ansage"
      >
        <TextareaField
          id="datenschutz-ansage"
          value={form.ansageBeginn}
          onChange={(v) => updateField("ansageBeginn", v)}
          placeholder="Dieses Gespräch wird zu Schulungs- und Qualitätssicherungszwecken aufgezeichnet. Ich bin Mira, der KI-Assistent."
          maxLength={500}
        />
      </FormField>
      <FormField label="Aufbewahrung Aufnahme & Transkript">
        <SelectField
          value={form.aufbewahrung}
          onChange={(v) => updateField("aufbewahrung", v)}
          options={[
            { value: "30", label: "30 Tage" },
            { value: "60", label: "60 Tage" },
            { value: "90", label: "90 Tage" },
            { value: "180", label: "180 Tage" },
          ]}
        />
      </FormField>
      <div
        className="rounded-[10px] border p-4"
        style={{ background: "#FFFBEB", borderColor: "#FDE68A" }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex-none" style={{ color: "#92400E" }}>
            <AlertTriangle size={16} />
          </span>
          <div>
            <p className="text-[13px] font-semibold" style={{ color: "#92400E" }}>
              DSGVO & StGB Hinweis
            </p>
            <p className="text-[12px] mt-1 leading-[1.45]" style={{ color: "#92400E" }}>
              Die Verarbeitung personenbezogener Daten unterliegt Art. 9 DSGVO (besonders sensible
              Daten), Art. 32 DSGVO (technisch-organisatorische Maßnahmen) sowie § 203 StGB
              (Verletzung von Privatgeheimnissen). Stellen Sie sicher, dass die Aufbewahrungsfrist
              mit Ihrer datenschutzrechtlichen Löschkonzeption vereinbar ist.
            </p>
          </div>
        </div>
      </div>
    </SectionCard>
  );

  const renderIdentitaetspruefung = () => (
    <SectionCard title="Identitätsprüfung">
      <InfoBox icon={<ShieldCheck size={16} />} title="Rechtlicher Rahmen">
        Die Identitätsprüfung ist nach DSGVO und Telemediengesetz erforderlich, um sicherzustellen,
        dass sensible Patientendaten nur an berechtigte Personen herausgegeben werden.
      </InfoBox>
      <div className="space-y-1">
        <div
          className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-4 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.06em]"
          style={{ color: "var(--gray-400)" }}
        >
          <span>Kontakttyp</span>
          <span>Prüfung</span>
          <span>Verfahren</span>
        </div>
        {form.idKontaktTyp.map((row) => (
          <div
            key={row.typ}
            className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-4 px-4 py-2.5 text-[13px] border-t"
            style={{ borderColor: "var(--gray-100)", color: "var(--gray-700)" }}
          >
            <span>{row.typ}</span>
            <span>{row.prüfung}</span>
            <span>{row.verfahren}</span>
          </div>
        ))}
      </div>
    </SectionCard>
  );

  const renderTicketRegeln = () => (
    <SectionCard title="Ticket-Regeln">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Gelb ab" helper="Benachrichtigung nach Stunden" htmlFor="ticket-gelb">
          <NumberField
            id="ticket-gelb"
            value={form.ticketGelbAb}
            onChange={(v) => updateField("ticketGelbAb", v)}
            min={1}
            max={72}
          />
        </FormField>
        <FormField label="Rot ab" helper="Benachrichtigung nach Stunden" htmlFor="ticket-rot">
          <NumberField
            id="ticket-rot"
            value={form.ticketRotAb}
            onChange={(v) => updateField("ticketRotAb", v)}
            min={1}
            max={72}
          />
        </FormField>
      </div>
      <Divider />
      <div>
        <p className="text-[13px] font-medium mb-2" style={{ color: "var(--gray-700)" }}>
          Kategorien
        </p>
        <div className="space-y-1">
          <div
            className="grid grid-cols-[160px_minmax(0,1fr)_72px_36px] gap-4 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.06em]"
            style={{ color: "var(--gray-400)" }}
          >
            <span>Name</span>
            <span>Beschreibung</span>
            <span className="text-right">Anzahl</span>
            <span />
          </div>
          {form.ticketKategorien.map((kat) => (
            <div
              key={kat.name}
              className="grid grid-cols-[160px_minmax(0,1fr)_72px_36px] gap-4 items-center px-4 py-2.5 text-[13px] border-t"
              style={{ borderColor: "var(--gray-100)", color: "var(--gray-700)" }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <ColorDot color={kat.farbe} />
                <span className="truncate">{kat.name}</span>
              </div>
              <span className="truncate text-[12px]" style={{ color: "var(--gray-500)" }}>
                {kat.beschreibung}
              </span>
              <span className="text-right tabular-nums">{kat.anzahl}</span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === kat.name ? null : kat.name)}
                  className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
                  style={{ color: "var(--gray-400)" }}
                  aria-label="Aktionen"
                >
                  <MoreHorizontal size={16} />
                </button>
                {openMenu === kat.name && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setOpenMenu(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setOpenMenu(null);
                      }}
                      role="presentation"
                      tabIndex={-1}
                    />
                    <div className="absolute right-0 top-full mt-1 z-20">
                      <KontextMenu
                        items={[
                          { label: "Bearbeiten", onClick: () => setOpenMenu(null) },
                          { label: "Archivieren", onClick: () => setOpenMenu(null) },
                          { label: "Löschen", onClick: () => setOpenMenu(null) },
                        ]}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="mt-3 inline-flex items-center gap-1.5 h-9 max-md:min-h-[44px] px-4 rounded-md text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
          style={{ background: "var(--brand-ink)" }}
        >
          <Plus size={14} /> Kategorie
        </button>
      </div>
      <Divider />
      <InfoBox>
        <p className="text-[13px] font-medium mb-1" style={{ color: "var(--gray-700)" }}>
          KI-Ticket-Einsortierung
        </p>
        Mira sortiert eingehende Anrufe automatisch in die passende Kategorie ein.
        <div className="mt-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 h-8 max-md:min-h-[44px] px-3 rounded-md text-[12px] font-medium border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
            style={{ borderColor: "var(--gray-300)", color: "var(--gray-700)" }}
          >
            <Sparkles size={14} /> Tickets neu einsortieren
          </button>
        </div>
      </InfoBox>
    </SectionCard>
  );

  const renderGesprächsverhalten = () => (
    <SectionCard title="Gesprächsverhalten">
      <FormField label="Umgebungsgeräusche">
        <SelectField
          value={form.umgebungsgeraeusche}
          onChange={(v) => updateField("umgebungsgeraeusche", v)}
          options={[
            { value: "none", label: "Keine (ruhige Umgebung)" },
            { value: "office", label: "Büro" },
            { value: "callcenter", label: "Callcenter" },
            { value: "cafe", label: "Café / öffentlicher Raum" },
          ]}
        />
      </FormField>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Maximale Anrufdauer" helper="In Minuten" htmlFor="gespraech-dauer">
          <NumberField
            id="gespraech-dauer"
            value={form.maxAnrufDauer}
            onChange={(v) => updateField("maxAnrufDauer", v)}
            min={1}
            max={120}
          />
        </FormField>
        <FormField label="Maximale Wartezeit" helper="In Minuten" htmlFor="gespraech-wartezeit">
          <NumberField
            id="gespraech-wartezeit"
            value={form.maxWartezeit}
            onChange={(v) => updateField("maxWartezeit", v)}
            min={1}
            max={30}
          />
        </FormField>
      </div>
    </SectionCard>
  );

  const renderTerminartenSection = () => (
    <SectionCard title="Terminarten">
      <div className="space-y-1">
        <div
          className="grid grid-cols-[1.5fr_90px_1.2fr_110px_110px_36px] gap-4 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.06em]"
          style={{ color: "var(--gray-400)" }}
        >
          <span>Terminart</span>
          <span>Dauer</span>
          <span>Kalender</span>
          <span>Puffer davor</span>
          <span>Puffer danach</span>
          <span />
        </div>
        {[
          {
            name: "Erstgespräch Neuaufnahme",
            dauer: "45 min",
            kalender: "Team-Kalender",
            pufferVor: "15 min",
            pufferNach: "10 min",
          },
          {
            name: "Telefonische Beratung",
            dauer: "20 min",
            kalender: "Persönlich",
            pufferVor: "5 min",
            pufferNach: "5 min",
          },
          {
            name: "Verordnungsbesprechung",
            dauer: "30 min",
            kalender: "Team-Kalender",
            pufferVor: "10 min",
            pufferNach: "10 min",
          },
        ].map((row) => (
          <div
            key={row.name}
            className="grid grid-cols-[1.5fr_90px_1.2fr_110px_110px_36px] gap-4 items-center px-4 py-2.5 text-[13px] border-t"
            style={{ borderColor: "var(--gray-100)", color: "var(--gray-700)" }}
          >
            <div className="min-w-0">
              <div className="truncate font-medium">{row.name}</div>
            </div>
            <span className="tabular-nums">{row.dauer}</span>
            <div className="flex items-center gap-1.5">
              <span className="truncate">{row.kalender}</span>
            </div>
            <span className="tabular-nums">
              <span
                className="inline-flex items-center h-[22px] px-2 rounded-full text-[11px] font-medium"
                style={{ background: "#F3F4F6", color: "#4B5563" }}
              >
                {row.pufferVor}
              </span>
            </span>
            <span className="tabular-nums">
              <span
                className="inline-flex items-center h-[22px] px-2 rounded-full text-[11px] font-medium"
                style={{ background: "#F3F4F6", color: "#4B5563" }}
              >
                {row.pufferNach}
              </span>
            </span>
            <button
              type="button"
              className="w-9 h-9 max-md:min-h-[44px] max-md:min-w-[44px] flex items-center justify-center rounded-md hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{ color: "var(--gray-400)" }}
              aria-label="Aktionen"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setShowTerminartModal(true)}
        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ background: "var(--brand-ink)" }}
      >
        <Plus size={14} /> Terminart anlegen
      </button>
    </SectionCard>
  );

  const renderGruppenkalenderSection = () => (
    <SectionCard title="Kalender">
      <div className="space-y-1">
        <div
          className="grid grid-cols-[1.5fr_1fr_140px_36px] gap-4 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.06em]"
          style={{ color: "var(--gray-400)" }}
        >
          <span>Name</span>
          <span>Quelle</span>
          <span>Status</span>
          <span />
        </div>
        {[
          {
            name: "Team-Kalender",
            quelle: "Google Workspace",
            status: "success" as const,
            statusLabel: "Verbunden",
          },
          {
            name: "Dienstplan",
            quelle: "Manuell",
            status: "success" as const,
            statusLabel: "Aktiv",
          },
        ].map((row) => (
          <div
            key={row.name}
            className="grid grid-cols-[1.5fr_1fr_140px_36px] gap-4 items-center px-4 py-2.5 text-[13px] border-t"
            style={{ borderColor: "var(--gray-100)", color: "var(--gray-700)" }}
          >
            <span className="truncate">{row.name}</span>
            <span className="text-[12px]" style={{ color: "var(--gray-500)" }}>
              {row.quelle}
            </span>
            <div>
              <StatusPill label={row.statusLabel} tone={row.status} />
            </div>
            <button
              type="button"
              className="w-9 h-9 max-md:min-h-[44px] max-md:min-w-[44px] flex items-center justify-center rounded-md hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{ color: "var(--gray-400)" }}
              aria-label="Aktionen"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setShowGruppenkalenderModal(true)}
        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
        style={{ background: "var(--brand-ink)" }}
      >
        <Plus size={14} /> Gruppenkalender hinzufügen
      </button>
    </SectionCard>
  );

  return (
    <div className="mt-6">
      <div className="flex gap-8 max-lg:flex-col">
        {!isTablet && !isMobile && renderRail()}
        {(isTablet || isMobile) && renderAccordion()}

        <div className="flex-1 min-w-0 space-y-6" id="einstellungen-content">
          <div id="section-identitaet">{renderIdentitaet()}</div>
          <div id="section-wissen">{renderWissen()}</div>
          <div id="section-telefonie">{renderTelefonie()}</div>
          <div id="section-notfall">{renderNotfall()}</div>
          <div id="section-rueckrufe">{renderRueckrufe()}</div>
          <div id="section-datenschutz">{renderDatenschutz()}</div>
          <div id="section-identitaetspruefung">{renderIdentitaetspruefung()}</div>
          <div id="section-ticket-regeln">{renderTicketRegeln()}</div>
          <div id="section-gespraechsverhalten">{renderGesprächsverhalten()}</div>

          <Divider />

          {renderTerminartenSection()}

          <Divider />

          {renderGruppenkalenderSection()}
        </div>
      </div>

      <div
        className="fixed bottom-0 right-0 left-0 md:left-[260px] h-16 bg-white border-t z-40 flex items-center justify-end gap-3 px-8 transition-transform duration-300"
        style={{
          borderColor: "var(--gray-200)",
          boxShadow: "0 -4px 12px rgba(10,10,15,.06)",
          transform: isDirty ? "translateY(0)" : "translateY(100%)",
        }}
      >
        {showSavedCheckmark ? (
          <div
            className="flex items-center gap-2 text-[13px] font-semibold"
            style={{ color: "var(--brand-ink)" }}
          >
            <Check size={16} /> Gespeichert
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleDiscard}
              className="h-9 max-md:min-h-[44px] px-4 rounded-md text-[13px] font-medium border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{
                borderColor: "var(--gray-300)",
                color: "var(--gray-700)",
                background: "#FFFFFF",
              }}
            >
              Verwerfen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 max-md:min-h-[44px] px-4 rounded-md text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,0.12)]"
              style={{ background: "var(--brand-ink)" }}
            >
              Speichern
            </button>
          </>
        )}
      </div>

      {showTerminartModal && (
        <TerminartModal
          onClose={() => setShowTerminartModal(false)}
          onCreated={() => {
            setShowTerminartModal(false);
            toast.success("Terminart angelegt.");
          }}
        />
      )}

      {showGruppenkalenderModal && (
        <GruppenkalenderModal
          onClose={() => setShowGruppenkalenderModal(false)}
          onCreated={() => {
            setShowGruppenkalenderModal(false);
            toast.success("Gruppenkalender verbunden. Mira gleicht Belegzeiten jetzt ab.");
          }}
        />
      )}

      {showAusfallDialog && (
        <AusfallNummerDialog
          currentNumber={form.ausfallNum}
          onClose={() => setShowAusfallDialog(false)}
          onSave={(num) => {
            updateField("ausfallNum", num);
            setShowAusfallDialog(false);
          }}
        />
      )}

      {showEskalationDialogIndex !== null && (
        <EskalationsstufeDialog
          index={showEskalationDialogIndex}
          number={form.eskalationNummern[showEskalationDialogIndex] ?? ""}
          onClose={() => setShowEskalationDialogIndex(null)}
          onSave={(num) => {
            const updated = [...form.eskalationNummern];
            updated[showEskalationDialogIndex] = num;
            updateField("eskalationNummern", updated);
            setShowEskalationDialogIndex(null);
          }}
          onRemove={() => {
            const updated = form.eskalationNummern.filter(
              (_, idx) => idx !== showEskalationDialogIndex
            );
            updateField("eskalationNummern", updated);
            setShowEskalationDialogIndex(null);
          }}
        />
      )}
    </div>
  );
}

// ─── Main page ──────────────────────────────────────────────────

const SEGMENTS: SubNavSegment[] = [
  { id: "overview", label: "Übersicht", icon: <LayoutGrid className="w-4 h-4" /> },
  { id: "tickets", label: "Tickets", icon: <Ticket className="w-4 h-4" />, count: 12 },
  { id: "contacts", label: "Kontakte", icon: <Users className="w-4 h-4" /> },
  { id: "knowledge", label: "Wissensdatenbank", icon: <BookOpen className="w-4 h-4" /> },
  { id: "settings", label: "Einstellungen", icon: <Settings className="w-4 h-4" /> },
];

export default function TelefonassistenzPage() {
  const { user } = useAuth();
  const roleShortcode = user?.roleShortcode ?? (user ? resolveRoleShortcode(user.role) : undefined);
  const [activeTab, setActiveTab] = useState("overview");
  const [telephoneActive, setTelephoneActive] = useState(true);
  const hasStoerung = false;
  const [contacts, setContacts] = useState<Contact[]>(MOCK_CONTACTS);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <PageContainer>
      <div
        className="pt-[28px] md:pt-[84px] pb-0 px-[32px] max-md:px-[24px] max-md:pb-[120px] max-sm:px-[16px] max-sm:pb-[100px]"
        style={{ maxWidth: "1184px", margin: "0 auto" }}
      >
        <div className="flex items-center gap-[14px] mb-4">
          <h1 className="text-[24px] font-semibold tracking-[-.01em] text-[#0A0A0F] m-0">
            Telefonassistenz
          </h1>
          <StatusToggle checked={telephoneActive} onCheckedChange={setTelephoneActive} />
        </div>

        <SubNav
          segments={SEGMENTS}
          active={activeTab}
          onSelect={setActiveTab}
          role={roleShortcode}
        />

        {activeTab === "overview" && (
          <>
            <div className="flex flex-col gap-3 mt-4">
              {hasStoerung && <AlertBanner type="stoerung" />}
            </div>

            <div className="mt-[20px] flex flex-col gap-[12px]">
              <AiCard
                title="3 Fragen konnte Mira diese Woche nicht beantworten."
                description='Am häufigsten: "Bieten Sie auch Tagespflege an?" (4×). Ein Eintrag in der Wissensdatenbank würde die Frage künftig direkt klären.'
                ctaLabel="Offene Fragen ansehen"
                onCtaClick={() => {}}
                onDismiss={() => {}}
              />
              <AiCard
                title="WhatsApp ist noch nicht verbunden."
                description="14 Anrufer:innen haben diese Woche nach einer Rückmeldung per WhatsApp gefragt."
                ctaLabel="Jetzt verbinden"
                onCtaClick={() => {}}
                onDismiss={() => {}}
              />
            </div>

            <div className="mt-[16px]">
              <EinrichtungsStepper />
            </div>

            <div className="mt-[16px]">
              <BilanzPanel />
            </div>

            <div className="mt-[16px] grid grid-cols-[1fr_440px] max-lg:grid-cols-1 gap-[16px] items-stretch">
              <OffeneTickets />
              <Aktivitaetslog />
            </div>
          </>
        )}

        {activeTab === "tickets" && (
          <div className="mt-6">
            <TelephoneEmptyState
              icon={Ticket}
              title="Noch kein Anruf"
              description="Sobald Anrufe eingehen oder du ein Ticket anlegst, erscheint die Übersicht hier."
              primaryAction={{
                label: "Aufgabe für Mira anlegen",
                onClick: () =>
                  showTelephoneToast({
                    message:
                      "Ticket angelegt. Mira ruft die Apotheke am Ring heute bis 17:00 Uhr an.",
                    type: "folgeschritt",
                    action: { label: "Öffnen", onClick: () => {} },
                  }),
              }}
              secondaryAction={{
                label: "Testanruf: +49 221 987 65 43",
                onClick: () => {},
                variant: "secondary",
              }}
            />
          </div>
        )}

        {activeTab === "contacts" && (
          <>
            <ContactsList
              contacts={contacts}
              totalCount={contacts.length}
              hasMore={false}
              onCreateContact={() => setShowCreateModal(true)}
              onOpenContact={(contact) => setSelectedContact(contact)}
            />
            <ContactCreateModal
              isOpen={showCreateModal}
              onClose={() => setShowCreateModal(false)}
            />
            {selectedContact && (
              <ContactDetailsModal
                key={selectedContact.id}
                isOpen={true}
                contact={selectedContact}
                onClose={() => setSelectedContact(null)}
                onSaved={(updated) => {
                  setContacts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                }}
                onDeleted={(id) => {
                  setContacts((prev) => prev.filter((c) => c.id !== id));
                }}
              />
            )}
          </>
        )}

        {activeTab === "knowledge" && (
          <div className="mt-6 text-center text-[#6B7280] text-[13px]">
            Wissensdatenbank — coming soon.
          </div>
        )}

        {activeTab === "settings" && <EinstellungenContent />}
      </div>

      <TelephoneToastContainer />
    </PageContainer>
  );
}
