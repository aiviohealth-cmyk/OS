'use client'

import { useState, useId } from 'react'
import { useRouter } from 'next/navigation'
import { getStoredUser } from '@/lib/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

type Step = 0 | 1 | 2

const STEP_LABELS = ['Pflegedienst', 'Erste Pflegekraft', 'Fertig']

const QUALIFICATION_OPTIONS = [
  { value: 'examinierte_pflegefachkraft', label: 'Examinierte Pflegefachkraft' },
  { value: 'pflegehelfer', label: 'Pflegehelfer/in' },
  { value: 'pflegeassistenz', label: 'Pflegeassistenz' },
  { value: 'wundexperte', label: 'Wundexperte/in' },
  { value: 'palliativpflege', label: 'Palliativpflege' },
]

const EMPLOYMENT_OPTIONS = [
  { value: 'vollzeit', label: 'Vollzeit' },
  { value: 'teilzeit', label: 'Teilzeit' },
  { value: 'minijob', label: 'Minijob' },
  { value: 'freelance', label: 'Freiberuflich' },
]

function StepIndicator({ current }: { current: Step }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {STEP_LABELS.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          <div className="flex flex-col items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors ${
                i < current
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : i === current
                  ? 'bg-white border-blue-600 text-blue-600'
                  : 'bg-white border-slate-300 text-slate-400'
              }`}
            >
              {i < current ? (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                i + 1
              )}
            </div>
            <span
              className={`text-xs mt-1 ${
                i === current ? 'text-blue-600 font-medium' : 'text-slate-400'
              }`}
            >
              {label}
            </span>
          </div>
          {i < STEP_LABELS.length - 1 && (
            <div
              className={`w-12 h-0.5 mb-4 transition-colors ${
                i < current ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )
}

function Step1Review() {
  const user = getStoredUser()
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Willkommen bei Aivio Health!
        </h2>
        <p className="text-sm text-slate-500">
          Ihr Pflegedienst wurde erfolgreich eingerichtet. Hier sind Ihre Zugangsdaten:
        </p>
      </div>

      <div className="bg-slate-50 rounded-lg p-4 space-y-2 border border-slate-200">
        {user && (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Ihr Name</span>
              <span className="font-medium text-slate-800">
                {user.firstName} {user.lastName}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">E-Mail</span>
              <span className="font-medium text-slate-800">{user.email}</span>
            </div>
          </>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-700">
          <strong>Nächster Schritt:</strong> Legen Sie Ihre erste Pflegekraft an – oder überspringen
          Sie diesen Schritt und erledigen Sie es später unter{' '}
          <strong>Mitarbeitende</strong>.
        </p>
      </div>
    </div>
  )
}

interface Step2Props {
  onCreated: () => void
  onSkip: () => void
}

function Step2Staff({ onCreated, onSkip }: Step2Props) {
  const uid = useId()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [qualification, setQualification] = useState('')
  const [employmentType, setEmploymentType] = useState('vollzeit')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const inputClass = (hasError: boolean) =>
    `w-full px-3 py-3 text-sm rounded-lg border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
      hasError ? 'border-red-400 focus:ring-red-400' : 'border-slate-300 focus:ring-blue-500'
    }`

  async function handleCreate() {
    if (!firstName.trim() || !lastName.trim()) {
      setError('Vor- und Nachname sind erforderlich')
      return
    }
    setError('')
    setIsLoading(true)
    try {
      const token = localStorage.getItem('auth-token')
      const body: Record<string, unknown> = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        employmentType,
      }
      if (qualification) body.qualifications = [qualification]

      const res = await fetch(`${API_URL}/api/v1/staff`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      })

      if (res.ok) {
        onCreated()
      } else {
        const data = await res.json().catch(() => ({}))
        setError(data?.error?.message ?? 'Fehler beim Anlegen der Pflegekraft')
      }
    } catch {
      setError('Verbindungsfehler. Bitte erneut versuchen.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">Erste Pflegekraft anlegen</h2>
        <p className="text-sm text-slate-500">
          Fügen Sie jetzt Ihr erstes Teammitglied hinzu. Sie können jederzeit weitere unter{' '}
          <strong>Mitarbeitende</strong> anlegen.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${uid}-firstName`} className="block text-sm font-medium text-slate-700 mb-1">
            Vorname <span aria-hidden="true" className="text-red-500">*</span>
          </label>
          <input
            id={`${uid}-firstName`}
            type="text"
            autoComplete="given-name"
            value={firstName}
            onChange={e => setFirstName(e.target.value)}
            placeholder="Anna"
            className={inputClass(false)}
          />
        </div>
        <div>
          <label htmlFor={`${uid}-lastName`} className="block text-sm font-medium text-slate-700 mb-1">
            Nachname <span aria-hidden="true" className="text-red-500">*</span>
          </label>
          <input
            id={`${uid}-lastName`}
            type="text"
            autoComplete="family-name"
            value={lastName}
            onChange={e => setLastName(e.target.value)}
            placeholder="Schmidt"
            className={inputClass(false)}
          />
        </div>
      </div>

      <div>
        <label htmlFor={`${uid}-qualification`} className="block text-sm font-medium text-slate-700 mb-1">
          Qualifikation <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <select
          id={`${uid}-qualification`}
          value={qualification}
          onChange={e => setQualification(e.target.value)}
          className={`${inputClass(false)} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")] bg-no-repeat bg-[right_12px_center]`}
        >
          <option value="">Bitte wählen…</option>
          {QUALIFICATION_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Beschäftigung</label>
        <div className="grid grid-cols-2 gap-2">
          {EMPLOYMENT_OPTIONS.map(opt => (
            <label
              key={opt.value}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors text-sm ${
                employmentType === opt.value
                  ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="employmentType"
                value={opt.value}
                checked={employmentType === opt.value}
                onChange={() => setEmploymentType(opt.value)}
                className="sr-only"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          onClick={handleCreate}
          disabled={isLoading}
          className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          {isLoading ? 'Wird angelegt…' : 'Pflegekraft anlegen'}
        </button>
        <button
          type="button"
          onClick={onSkip}
          disabled={isLoading}
          className="w-full min-h-[48px] bg-white text-slate-600 rounded-lg text-sm font-medium border border-slate-200 hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50 transition-colors"
        >
          Später einrichten
        </button>
      </div>
    </div>
  )
}

function Step3Done() {
  const router = useRouter()
  return (
    <div className="space-y-5 text-center">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <svg
          className="w-8 h-8 text-green-600"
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
        <h2 className="text-lg font-semibold text-slate-800 mb-1">Alles bereit!</h2>
        <p className="text-sm text-slate-500">
          Ihr Pflegedienst ist eingerichtet. Sie können jetzt alle Module nutzen.
        </p>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-left space-y-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Nächste Schritte</p>
        <ul className="space-y-2 text-sm text-slate-700">
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0">1</span>
            <span>Patienten anlegen unter <strong>Stammdaten → Patienten</strong></span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0">2</span>
            <span>Weitere Mitarbeitende einladen unter <strong>Mitarbeitende</strong></span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0">3</span>
            <span>Erste Tour planen unter <strong>Touren</strong></span>
          </li>
        </ul>
      </div>

      <button
        type="button"
        onClick={() => router.push('/dashboard')}
        className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      >
        Zum Dashboard →
      </button>
    </div>
  )
}

export default function OnboardingWizard() {
  const [step, setStep] = useState<Step>(0)

  return (
    <div className="w-full max-w-lg">
      <div className="text-center mb-2">
        <h1 className="text-xl font-bold text-slate-900">Aivio Health</h1>
        <p className="text-slate-500 text-sm mt-0.5">Schnelleinrichtung</p>
      </div>

      <StepIndicator current={step} />

      <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
        {step === 0 && (
          <>
            <Step1Review />
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Weiter →
              </button>
            </div>
          </>
        )}

        {step === 1 && (
          <Step2Staff
            onCreated={() => setStep(2)}
            onSkip={() => setStep(2)}
          />
        )}

        {step === 2 && <Step3Done />}
      </div>

      <p className="text-center text-xs text-slate-400 mt-6">
        Aivio Health · DSGVO-konform · Daten in der EU
      </p>
    </div>
  )
}
