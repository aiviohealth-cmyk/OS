'use client'

import { useState, useId } from 'react'
import { useRouter } from 'next/navigation'
import { getStoredUser } from '@/lib/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.aivio.health'

type Step = 0 | 1 | 2

const STEP_LABELS = ['Pflegedienst', 'Ersten Mitarbeiter einladen', 'Fertig']

const ROLE_OPTIONS = [
  { value: 'coordinator', label: 'Pflegedienstleitung / Koordination' },
  { value: 'caregiver', label: 'Pflegekraft' },
  { value: 'billing', label: 'Abrechnung' },
  { value: 'readonly', label: 'Lesezugriff' },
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
              className={`text-xs mt-1 whitespace-nowrap ${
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
          <strong>Nächster Schritt:</strong> Laden Sie Ihr erstes Teammitglied ein – oder überspringen
          Sie diesen Schritt und erledigen Sie es später unter{' '}
          <strong>Mitarbeitende</strong>.
        </p>
      </div>
    </div>
  )
}

interface MagicLinkDisplayProps {
  invitedName: string
  invitedEmail: string
  inviteLink: string
  onInviteAnother: () => void
  onContinue: () => void
}

function MagicLinkDisplay({
  invitedName,
  invitedEmail,
  inviteLink,
  onInviteAnother,
  onContinue,
}: MagicLinkDisplayProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // fallback: select the text in the input
      const el = document.getElementById('invite-link-input') as HTMLInputElement | null
      el?.select()
    }
  }

  return (
    <div className="space-y-4">
      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <svg className="w-6 h-6 text-green-600" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      <div className="text-center">
        <h2 className="text-base font-semibold text-slate-800">
          Einladungslink für {invitedName}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Sende diesen Link an <strong>{invitedEmail}</strong>.{' '}
          E-Mail-Versand wird in Kürze automatisch aktiviert.
        </p>
      </div>

      <div className="space-y-2">
        <input
          id="invite-link-input"
          type="text"
          readOnly
          value={inviteLink}
          className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Einladungslink"
          onClick={e => (e.target as HTMLInputElement).select()}
        />
        <button
          type="button"
          onClick={handleCopy}
          className={`w-full min-h-[44px] rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
            copied
              ? 'bg-green-600 text-white focus-visible:ring-green-500'
              : 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 focus-visible:ring-blue-500'
          }`}
        >
          {copied ? 'Link kopiert ✓' : 'Link kopieren'}
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-700">
        <strong>Hinweis:</strong> E-Mail-Versand ist noch nicht aktiv (DNS ausstehend). Bitte teile den Link manuell.
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={onInviteAnother}
          className="w-full min-h-[48px] bg-white text-blue-600 rounded-lg text-sm font-medium border border-blue-200 hover:bg-blue-50 active:bg-blue-100 transition-colors"
        >
          Weitere einladen
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="w-full min-h-[48px] bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 active:bg-slate-300 transition-colors"
        >
          Weiter →
        </button>
      </div>
    </div>
  )
}

interface Step2Props {
  onDone: () => void
  onSkip: () => void
}

function Step2Invite({ onDone, onSkip }: Step2Props) {
  const uid = useId()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('caregiver')
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string; email?: string; api?: string }>({})
  const [isLoading, setIsLoading] = useState(false)
  const [inviteResult, setInviteResult] = useState<{
    name: string
    email: string
    link: string
  } | null>(null)

  const inputClass = (field: keyof typeof errors) =>
    `w-full px-3 py-3 text-sm rounded-lg border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
      errors[field] ? 'border-red-400 focus:ring-red-400' : 'border-slate-300 focus:ring-blue-500'
    }`

  function validate() {
    const next: typeof errors = {}
    if (!firstName.trim()) next.firstName = 'Vorname ist erforderlich'
    if (!lastName.trim()) next.lastName = 'Nachname ist erforderlich'
    if (!email.trim()) {
      next.email = 'E-Mail ist erforderlich'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Ungültiges E-Mail-Format'
    }
    return next
  }

  async function handleInvite() {
    const validation = validate()
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    setErrors({})
    setIsLoading(true)
    try {
      const token = localStorage.getItem('auth-token')
      const res = await fetch(`${API_URL}/api/v1/auth/invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          role,
        }),
      })

      const data = await res.json().catch(() => ({}))

      if (res.ok || res.status === 201) {
        const inviteToken = data.inviteToken as string
        const inviteLink = `${APP_URL}/invite/accept?token=${inviteToken}`
        setInviteResult({
          name: `${firstName.trim()} ${lastName.trim()}`,
          email: email.trim(),
          link: inviteLink,
        })
        return
      }

      if (res.status === 409) {
        setErrors({ email: 'Diese E-Mail-Adresse ist in Ihrer Organisation bereits vorhanden.' })
      } else if (res.status === 403) {
        setErrors({ api: 'Sie haben keine Berechtigung, Mitarbeitende einzuladen.' })
      } else {
        setErrors({ api: data.error ?? 'Einladung fehlgeschlagen. Bitte erneut versuchen.' })
      }
    } catch {
      setErrors({ api: 'Verbindungsfehler. Bitte erneut versuchen.' })
    } finally {
      setIsLoading(false)
    }
  }

  function handleInviteAnother() {
    setFirstName('')
    setLastName('')
    setEmail('')
    setRole('caregiver')
    setErrors({})
    setInviteResult(null)
  }

  if (inviteResult) {
    return (
      <MagicLinkDisplay
        invitedName={inviteResult.name}
        invitedEmail={inviteResult.email}
        inviteLink={inviteResult.link}
        onInviteAnother={handleInviteAnother}
        onContinue={onDone}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">Ersten Mitarbeiter einladen</h2>
        <p className="text-sm text-slate-500">
          Laden Sie Ihr erstes Teammitglied ein. Sie können jederzeit weitere unter{' '}
          <strong>Mitarbeitende</strong> einladen.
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
            onChange={e => { setFirstName(e.target.value); setErrors((p: typeof errors) => ({ ...p, firstName: undefined })) }}
            placeholder="Anna"
            className={inputClass('firstName')}
            aria-describedby={errors.firstName ? `${uid}-firstName-err` : undefined}
          />
          {errors.firstName && (
            <p id={`${uid}-firstName-err`} role="alert" className="mt-1 text-xs text-red-600">{errors.firstName}</p>
          )}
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
            onChange={e => { setLastName(e.target.value); setErrors((p: typeof errors) => ({ ...p, lastName: undefined })) }}
            placeholder="Schmidt"
            className={inputClass('lastName')}
            aria-describedby={errors.lastName ? `${uid}-lastName-err` : undefined}
          />
          {errors.lastName && (
            <p id={`${uid}-lastName-err`} role="alert" className="mt-1 text-xs text-red-600">{errors.lastName}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor={`${uid}-email`} className="block text-sm font-medium text-slate-700 mb-1">
          E-Mail-Adresse <span aria-hidden="true" className="text-red-500">*</span>
        </label>
        <input
          id={`${uid}-email`}
          type="email"
          autoComplete="email"
          value={email}
          onChange={e => { setEmail(e.target.value); setErrors((p: typeof errors) => ({ ...p, email: undefined })) }}
          placeholder="anna.schmidt@pflegedienst.de"
          className={inputClass('email')}
          aria-describedby={errors.email ? `${uid}-email-err` : undefined}
        />
        {errors.email && (
          <p id={`${uid}-email-err`} role="alert" className="mt-1 text-xs text-red-600">{errors.email}</p>
        )}
      </div>

      <div>
        <label htmlFor={`${uid}-role`} className="block text-sm font-medium text-slate-700 mb-1">
          Rolle
        </label>
        <select
          id={`${uid}-role`}
          value={role}
          onChange={e => setRole(e.target.value)}
          className={`${inputClass('api')} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")] bg-no-repeat bg-[right_12px_center]`}
        >
          {ROLE_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {errors.api && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {errors.api}
        </div>
      )}

      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          onClick={handleInvite}
          disabled={isLoading}
          className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          {isLoading ? 'Einladung läuft…' : 'Einladungslink erstellen'}
        </button>
        <button
          type="button"
          onClick={onSkip}
          disabled={isLoading}
          className="w-full min-h-[48px] bg-white text-slate-600 rounded-lg text-sm font-medium border border-slate-200 hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50 transition-colors"
        >
          Jetzt überspringen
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
          <Step2Invite
            onDone={() => setStep(2)}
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
