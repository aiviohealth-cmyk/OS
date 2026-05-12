"use client";

import { useState, useEffect } from "react";

type SubTab =
  | "uebersicht"
  | "besuchsbericht"
  | "vitalwerte"
  | "wundmanagement"
  | "medikation"
  | "assessments";

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "uebersicht", label: "Übersicht" },
  { id: "besuchsbericht", label: "Besuchsbericht" },
  { id: "vitalwerte", label: "Vitalwerte" },
  { id: "wundmanagement", label: "Wundmanagement" },
  { id: "medikation", label: "Medikation" },
  { id: "assessments", label: "Assessments" },
];

export function PflegedokuTab({ patientId }: { patientId: string }) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("uebersicht");

  return (
    <div className="flex flex-col h-full">
      {/* Sub-tab bar */}
      <div className="flex border-b border-gray-200 bg-white shrink-0 overflow-x-auto">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`flex-shrink-0 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap sm:text-sm ${
              activeSubTab === tab.id
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
            aria-selected={activeSubTab === tab.id}
            role="tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-tab content */}
      <div className="flex-1 overflow-y-auto">
        {activeSubTab === "uebersicht" && <UebersichtSubTab patientId={patientId} />}
        {activeSubTab === "besuchsbericht" && <BesuchsberichtSubTab patientId={patientId} />}
        {activeSubTab === "vitalwerte" && <VitalwerteSubTab patientId={patientId} />}
        {activeSubTab === "wundmanagement" && <WundmanagementSubTab patientId={patientId} />}
        {activeSubTab === "medikation" && <MedikationSubTab patientId={patientId} />}
        {activeSubTab === "assessments" && <AssessmentsSubTab patientId={patientId} />}
      </div>
    </div>
  );
}

function UebersichtSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center">
        <ClipboardListIcon className="w-7 h-7 text-blue-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Pflegedokumentation Übersicht</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Alle Dokumentationseinträge für diesen Klienten werden hier zentral angezeigt.
        </p>
      </div>
      <div className="flex gap-2 mt-2">
        <button
          type="button"
          className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          Zum Doku-Modul
        </button>
      </div>
    </div>
  );
}

function BesuchsberichtSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center">
        <ClipboardCheckIcon className="w-7 h-7 text-green-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Besuchsberichte</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Dokumentation der Pflegebesuche mit Tätigkeitsnachweisen.
        </p>
      </div>
    </div>
  );
}

function VitalwerteSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
        <HeartPulseIcon className="w-7 h-7 text-red-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Vitalwerte</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Blutdruck, Puls, Temperatur und andere Vitalparameter.
        </p>
      </div>
    </div>
  );
}

function WundmanagementSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-purple-50 flex items-center justify-center">
        <BandageIcon className="w-7 h-7 text-purple-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Wundmanagement</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Wunddokumentation und Verbandswechsel.
        </p>
      </div>
    </div>
  );
}

function MedikationSubTab({ patientId }: { patientId: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center">
        <PillIcon className="w-7 h-7 text-amber-600" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900">Medikation</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">
          Medikamentenplan und Verabreichungsnachweise.
        </p>
      </div>
    </div>
  );
}

// Icons

function ClipboardListIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4" />
      <path d="M9 12h6" />
      <path d="M9 16h6" />
    </svg>
  );
}

function ClipboardCheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function HeartPulseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      <path d="M3.22 12H9.5l.5 9 2-9.5L14 12h6.78" />
    </svg>
  );
}

function BandageIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 10v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2Z" />
      <path d="M14 10V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v4" />
      <path d="M10 14v4a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-4" />
      <path d="M6 10V6" />
      <path d="M18 14v4" />
    </svg>
  );
}

function PillIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
      <path d="m8.5 8.5 7 7" />
    </svg>
  );
}

// Assessment Types
interface BarthelScores {
  essen: number;
  baden: number;
  koerperpflege: number;
  an_auskleiden: number;
  stuhlkontrolle: number;
  harnkontrolle: number;
  toilettenbenutzung: number;
  transfer: number;
  mobilitaet: number;
  treppensteigen: number;
}

interface BarthelAssessment {
  id: string;
  assessment_type: "barthel";
  assessment_datum: string;
  score_total: number;
  scores_detail: BarthelScores;
  bewertet_von: string;
  notizen: string;
  createdAt: string;
}

interface NRSAssessment {
  id: string;
  assessment_type: "nrs";
  assessment_datum: string;
  score_total: number;
  scores_detail: {
    lokalisierung: string;
    schmerzcharakter: string;
  };
  bewertet_von: string;
  notizen: string;
  createdAt: string;
}

interface BradenScores {
  sinnesempfinden: number;
  feuchtigkeit: number;
  aktivitaet: number;
  bewegungsfaehigkeit: number;
  ernaehrung: number;
  reibung_scherkraefte: number;
}

interface BradenAssessment {
  id: string;
  assessment_type: "braden";
  assessment_datum: string;
  score_total: number;
  scores_detail: BradenScores;
  bewertet_von: string;
  notizen: string;
  createdAt: string;
}

type Assessment = BarthelAssessment | NRSAssessment | BradenAssessment;

function AssessmentsSubTab({ patientId }: { patientId: string }) {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState<{ type: "barthel" | "nrs" | "braden" } | null>(null);

  useEffect(() => {
    const fetchAssessments = async () => {
      try {
        const response = await fetch(`/api/v1/stammdaten/patients/${patientId}/assessments`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (response.ok) {
          const result = await response.json();
          setAssessments(result.data || []);
        }
      } catch (error) {
        console.error("Failed to fetch assessments:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAssessments();
  }, [patientId]);

  const getLatestAssessment = (type: "barthel" | "nrs" | "braden") => {
    const filtered = assessments.filter((a) => a.assessment_type === type);
    return filtered.length > 0 ? filtered[0] : null;
  };

  return (
    <div className="p-4 space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Assessments</h3>

      {/* Barthel-Index Accordion */}
      <AssessmentAccordion
        title="Barthel-Index"
        latest={getLatestAssessment("barthel") as BarthelAssessment | null}
        onAddNew={() => setShowModal({ type: "barthel" })}
        scoreLabel="Barthel Score"
        maxScore={100}
      />

      {/* Schmerzerfassung (NRS) Accordion */}
      <AssessmentAccordion
        title="Schmerzerfassung (NRS)"
        latest={getLatestAssessment("nrs") as NRSAssessment | null}
        onAddNew={() => setShowModal({ type: "nrs" })}
        scoreLabel="NRS Score"
        maxScore={10}
      />

      {/* Braden-Skala Accordion */}
      <AssessmentAccordion
        title="Braden-Skala"
        latest={getLatestAssessment("braden") as BradenAssessment | null}
        onAddNew={() => setShowModal({ type: "braden" })}
        scoreLabel="Braden Score"
        maxScore={23}
        showRiskBadge
      />

      {showModal && (
        <AssessmentModal
          type={showModal.type}
          patientId={patientId}
          onClose={() => setShowModal(null)}
          onSave={(newAssessment) => {
            setAssessments([newAssessment, ...assessments]);
            setShowModal(null);
          }}
        />
      )}
    </div>
  );
}

interface AssessmentAccordionProps {
  title: string;
  latest: Assessment | null;
  onAddNew: () => void;
  scoreLabel: string;
  maxScore: number;
  showRiskBadge?: boolean;
}

function AssessmentAccordion({
  title,
  latest,
  onAddNew,
  scoreLabel,
  maxScore,
  showRiskBadge,
}: AssessmentAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);

  const getRiskBadge = (score: number) => {
    if (score >= 18) return { color: "bg-green-100 text-green-800", text: "Kein Risiko" };
    if (score >= 13) return { color: "bg-yellow-100 text-yellow-800", text: "Mittleres Risiko" };
    return { color: "bg-red-100 text-red-800", text: "Hohes Risiko" };
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-900">{title}</h4>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="text-gray-500 hover:text-gray-700"
        >
          {isOpen ? (
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-label="collapse"
              aria-hidden="true"
            >
              <title>Collapse</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 15l7-7 7 7"
              />
            </svg>
          ) : (
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-label="expand"
              aria-hidden="true"
            >
              <title>Expand</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          )}
        </button>
      </div>
      {isOpen && (
        <div className="p-4 bg-white">
          {latest ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {scoreLabel}: {latest.score_total}/{maxScore}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(latest.assessment_datum).toLocaleDateString("de-DE")}
                  </p>
                </div>
                {showRiskBadge && "score_total" in latest && (
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded ${
                      getRiskBadge(latest.score_total).color
                    }`}
                  >
                    {getRiskBadge(latest.score_total).text}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Noch kein Assessment</p>
          )}
          <button
            type="button"
            onClick={onAddNew}
            className="mt-3 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            + Neues Assessment
          </button>
        </div>
      )}
    </div>
  );
}

function AssessmentModal({
  type,
  patientId,
  onClose,
  onSave,
}: {
  type: "barthel" | "nrs" | "braden";
  patientId: string;
  onClose: () => void;
  onSave: (assessment: Assessment) => void;
}) {
  const [formData, setFormData] = useState<any>({
    assessment_datum: new Date().toISOString().split("T")[0],
    scores_detail: {},
    notizen: "",
    bewertet_von: "",
  });
  const [saving, setSaving] = useState(false);

  const calculateBarthelTotal = (scores: Partial<BarthelScores>) => {
    return Object.values(scores).reduce((sum, val) => sum + (val || 0), 0);
  };

  const calculateBradenTotal = (scores: Partial<BradenScores>) => {
    return Object.values(scores).reduce((sum, val) => sum + (val || 0), 0);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const payload = {
        assessment_type: type,
        assessment_datum: formData.assessment_datum,
        score_total:
          type === "barthel"
            ? calculateBarthelTotal(formData.scores_detail)
            : type === "braden"
              ? calculateBradenTotal(formData.scores_detail)
              : formData.scores_detail?.score || 0,
        scores_detail: formData.scores_detail,
        bewertet_von: formData.bewertet_von,
        notizen: formData.notizen,
      };

      const response = await fetch(`/api/v1/stammdaten/patients/${patientId}/assessments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const result = await response.json();
        onSave(result.data);
      }
    } catch (error) {
      console.error("Failed to save assessment:", error);
    } finally {
      setSaving(false);
    }
  };

  const barthelItems = [
    { key: "essen", label: "Essen", options: [0, 5, 10] },
    { key: "baden", label: "Baden", options: [0, 5] },
    { key: "koerperpflege", label: "Körperpflege", options: [0, 5] },
    { key: "an_auskleiden", label: "An-/Auskleiden", options: [0, 5, 10] },
    { key: "stuhlkontrolle", label: "Stuhlkontrolle", options: [0, 5, 10] },
    { key: "harnkontrolle", label: "Harnkontrolle", options: [0, 5, 10] },
    { key: "toilettenbenutzung", label: "Toilettenbenutzung", options: [0, 5, 10] },
    { key: "transfer", label: "Bett/Stuhl-Transfer", options: [0, 5, 10, 15] },
    { key: "mobilitaet", label: "Mobilität", options: [0, 5, 10, 15] },
    { key: "treppensteigen", label: "Treppensteigen", options: [0, 5, 10] },
  ];

  const bradenItems = [
    { key: "sinnesempfinden", label: "Sinnesempfinden", options: [1, 2, 3, 4] },
    { key: "feuchtigkeit", label: "Feuchtigkeit", options: [1, 2, 3, 4] },
    { key: "aktivitaet", label: "Aktivität", options: [1, 2, 3, 4] },
    { key: "bewegungsfaehigkeit", label: "Bewegungsfähigkeit", options: [1, 2, 3, 4] },
    { key: "ernaehrung", label: "Ernährung", options: [1, 2, 3, 4] },
    { key: "reibung_scherkraefte", label: "Reibung/Scherkräfte", options: [1, 2, 3] },
  ];

  const nrsOptions = ["stechend", "brennend", "dumpf", "drückend", "krampfartig", "ziehend"];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {type === "barthel" && "Barthel-Index"}
          {type === "nrs" && "Schmerzerfassung (NRS)"}
          {type === "braden" && "Braden-Skala"}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          aria-label="Close modal"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <title>Close</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <div className="space-y-4">
          {type === "barthel" && (
            <>
              {barthelItems.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4">
                  <label
                    htmlFor={`barthel-${item.key}`}
                    className="text-sm font-medium text-gray-700 whitespace-nowrap"
                  >
                    {item.label}
                  </label>
                  <select
                    id={`barthel-${item.key}`}
                    value={formData.scores_detail?.[item.key] || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        scores_detail: {
                          ...formData.scores_detail,
                          [item.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                  >
                    <option value="">Auswählen</option>
                    {item.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              <div className="border-t pt-2">
                <p className="text-sm font-medium text-gray-900">
                  Gesamtsumme: {calculateBarthelTotal(formData.scores_detail || {})}/100
                </p>
              </div>
            </>
          )}

          {type === "nrs" && (
            <>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="nrs-score-label"
                  className="text-sm font-medium text-gray-700 whitespace-nowrap"
                >
                  Schmerzscore (0-10)
                </label>
                <input
                  id="nrs-score"
                  type="range"
                  min="0"
                  max="10"
                  value={formData.scores_detail?.score || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      scores_detail: { ...formData.scores_detail, score: Number(e.target.value) },
                    })
                  }
                  className="w-48"
                  aria-labelledby="nrs-score-label"
                />
                <span className="text-sm font-medium w-8">
                  {formData.scores_detail?.score || 0}
                </span>
              </div>
              <div>
                <label
                  htmlFor="nrs-lokalisierung"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Lokalisierung
                </label>
                <input
                  id="nrs-lokalisierung"
                  type="text"
                  value={formData.scores_detail?.lokalisierung || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      scores_detail: { ...formData.scores_detail, lokalisierung: e.target.value },
                    })
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="nrs-schmerzcharakter"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Schmerzcharakter
                </label>
                <select
                  id="nrs-schmerzcharakter"
                  value={formData.scores_detail?.schmerzcharakter || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      scores_detail: {
                        ...formData.scores_detail,
                        schmerzcharakter: e.target.value,
                      },
                    })
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="">Auswählen</option>
                  {nrsOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {type === "braden" && (
            <>
              {bradenItems.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4">
                  <label
                    htmlFor={`braden-${item.key}`}
                    className="text-sm font-medium text-gray-700 whitespace-nowrap"
                  >
                    {item.label}
                  </label>
                  <select
                    id={`braden-${item.key}`}
                    value={formData.scores_detail?.[item.key] || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        scores_detail: {
                          ...formData.scores_detail,
                          [item.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="border border-gray-300 rounded-md px-2 py-1 text-sm"
                  >
                    <option value="">Auswählen</option>
                    {item.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              <div className="border-t pt-2">
                <p className="text-sm font-medium text-gray-900">
                  Gesamtsumme: {calculateBradenTotal(formData.scores_detail || {})}/23
                </p>
              </div>
            </>
          )}

          <div>
            <label htmlFor="bewertet-von" className="block text-sm font-medium text-gray-700 mb-1">
              Bewertet von
            </label>
            <input
              id="bewertet-von"
              type="text"
              value={formData.bewertet_von}
              onChange={(e) => setFormData({ ...formData, bewertet_von: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="notizen" className="block text-sm font-medium text-gray-700 mb-1">
              Notizen
            </label>
            <textarea
              id="notizen"
              value={formData.notizen}
              onChange={(e) => setFormData({ ...formData, notizen: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              rows={3}
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            Speichern
          </button>
        </div>
      </div>
    </div>
  );
}
