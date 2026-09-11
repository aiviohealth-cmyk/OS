"use client";

import styles from "./OAuthButtons.module.css";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export type OAuthProvider = "google" | "microsoft" | "apple";

interface OAuthButtonsProps {
  mode: "login" | "signup";
  module?: string | null;
}

const PROVIDERS: { id: OAuthProvider; label: string; icon: React.ReactNode }[] = [
  {
    id: "google",
    label: "Mit Google anmelden",
    icon: (
      <svg className={styles["oauth-icon"]} viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    ),
  },
  {
    id: "microsoft",
    label: "Mit Microsoft anmelden",
    icon: (
      <svg className={styles["oauth-icon"]} viewBox="0 0 21 21" aria-hidden="true">
        <rect x="1" y="1" width="9" height="9" fill="#F25022" />
        <rect x="11" y="1" width="9" height="9" fill="#00A4EF" />
        <rect x="1" y="11" width="9" height="9" fill="#7FBA00" />
        <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
      </svg>
    ),
  },
  {
    id: "apple",
    label: "Mit Apple anmelden",
    icon: (
      <svg className={styles["oauth-icon"]} viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M14.94 6.07c.59-.73.97-1.71.86-2.72-.87.06-1.87.56-2.51 1.28-.52.59-1 1.52-.86 2.42.93.06 1.86-.48 2.51-1zM17.78 10.97c-.06-2.34 1.57-3.57 1.57-3.57s-.86-1.24-2.18-1.24-2.17.84-3.25.84c-1.07 0-1.76-.8-2.92-.8s-1.96.83-2.77 1.53c-1.16.98-2.07 3.07-1.72 5.44.35 2.46 1.74 4.71 2.62 5.62.52.56 1.14.96 1.84 1.02.58.06.77-.41 1.48-.41.7 0 .89.41 1.5.39.66-.02 1.2-.49 1.7-1.04.53-.6 1-1.5 1.38-2.46.15-.42-.61-1.27-1.19-2.07-.33-.48-.84-1.16-.76-1.83.07-.72.82-1.06 1.22-1.22s.9-.34 1.22-.5c.14-.08.28-.17.39-.28.38-.42.62-1.08.55-1.72z"
        />
      </svg>
    ),
  },
];

function startOAuth(provider: OAuthProvider, mode: string, module: string | null | undefined) {
  const params = new URLSearchParams();
  params.set("mode", mode);
  if (module) params.set("module", module);
  const url = `${API_URL}/api/v1/auth/oauth/${provider}/start?${params.toString()}`;
  window.location.href = url;
}

export default function OAuthButtons({ mode, module }: OAuthButtonsProps) {
  return (
    <fieldset className={styles["oauth-group"]} aria-label="Anmeldung über externen Provider">
      <legend className={styles["sr-only"]}>OAuth Provider Auswahl</legend>
      {PROVIDERS.map((provider) => (
        <button
          key={provider.id}
          type="button"
          className={styles["oauth-btn"]}
          onClick={() => startOAuth(provider.id, mode, module)}
          aria-label={provider.label}
        >
          {provider.icon}
          <span>{provider.label}</span>
        </button>
      ))}
    </fieldset>
  );
}
