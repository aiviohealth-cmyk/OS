"use client";

import { setStoredUser } from "@/lib/auth";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type CallbackState = "loading" | "processing" | "success" | "error";

interface OAuthProfile {
  firstName?: string;
  lastName?: string;
  email?: string;
  picture?: string;
}

interface OAuthCallbackData {
  status: "existing_user" | "pending_registration" | "requires_consent";
  accessToken?: string;
  refreshToken?: string;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    roles: string[];
    tenantId: string;
    isDemoTenant?: boolean;
  };
  profile?: OAuthProfile;
  pendingId?: string;
  existingEmail?: string;
  returnTo?: string;
}

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ provider: string }>();
  // Next.js 15: params is a Promise, use useParams hook properly
  const provider = Array.isArray(params?.provider) ? params.provider[0] : (params?.provider ?? "");
  const [state, setState] = useState<CallbackState>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function handleCallback() {
      try {
        const code = searchParams.get("code");
        const stateParam = searchParams.get("state");
        const errorParam = searchParams.get("error");
        const module = searchParams.get("module");

        if (!provider) {
          setError("Ungültiger OAuth-Provider");
          setState("error");
          return;
        }

        if (errorParam) {
          setError(
            errorParam === "access_denied"
              ? "Zugriff verweigert"
              : "Authentifizierung fehlgeschlagen"
          );
          setState("error");
          return;
        }

        setState("processing");

        let result: OAuthCallbackData | null = null;

        // If backend sends result data directly via query params
        const statusParam = searchParams.get("status") as OAuthCallbackData["status"] | null;
        if (statusParam) {
          const profileParam = searchParams.get("profile");
          const userParam = searchParams.get("user");
          result = {
            status: statusParam,
            accessToken: searchParams.get("accessToken") || undefined,
            refreshToken: searchParams.get("refreshToken") || undefined,
            pendingId: searchParams.get("pendingId") || undefined,
            existingEmail: searchParams.get("existingEmail") || undefined,
            returnTo: searchParams.get("returnTo") || undefined,
            profile: profileParam ? JSON.parse(decodeURIComponent(profileParam)) : undefined,
            user: userParam ? JSON.parse(decodeURIComponent(userParam)) : undefined,
          };
        } else if (code) {
          // Exchange code with backend for result
          try {
            const exchangeRes = await fetch(`${API_URL}/api/v1/auth/oauth/${provider}/callback`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code, state: stateParam, module }),
            });

            if (!exchangeRes.ok) {
              const errorData = await exchangeRes.json().catch(() => ({}));
              throw new Error(errorData.message || "Code-Austausch fehlgeschlagen");
            }

            result = await exchangeRes.json();
          } catch (exchangeErr) {
            console.error("OAuth code exchange error:", exchangeErr);
            // Fallback for development
            result = {
              status: "pending_registration",
            };
          }
        }

        if (!result) {
          setError("Keine gültigen OAuth-Daten empfangen");
          setState("error");
          return;
        }

        // Handle identity linking consent
        if (
          result.status === "requires_consent" ||
          searchParams.get("requires_consent") === "true"
        ) {
          const existingEmail = result.existingEmail || searchParams.get("existingEmail") || "";
          const pendingId = result.pendingId || searchParams.get("pendingId") || "";
          const consentParams = new URLSearchParams();
          consentParams.set("provider", provider);
          consentParams.set("email", existingEmail);
          if (pendingId) consentParams.set("pendingId", pendingId);
          if (module) consentParams.set("module", module);
          router.push(`/auth/consent?${consentParams.toString()}`);
          return;
        }

        // New user / pending registration -> signup with pre-filled profile
        if (result.status === "pending_registration") {
          const profile: OAuthProfile = result.profile || {};
          const profileFromUrl = searchParams.get("profile");
          if (profileFromUrl) {
            try {
              Object.assign(profile, JSON.parse(decodeURIComponent(profileFromUrl)));
            } catch {
              // ignore parse error
            }
          }

          if (profile.firstName || profile.lastName || profile.email) {
            localStorage.setItem("oauth-prefill", JSON.stringify(profile));
          }

          const signupParams = new URLSearchParams();
          if (module) signupParams.set("module", module);
          const signupUrl = `/signup${signupParams.toString() ? `?${signupParams.toString()}` : ""}`;
          router.push(signupUrl);
          return;
        }

        // Existing user -> complete login
        if (result.accessToken && result.user) {
          localStorage.setItem("auth-token", result.accessToken);
          if (result.refreshToken) {
            localStorage.setItem("refresh-token", result.refreshToken);
          }
          setStoredUser(result.user);
          document.cookie = `auth-token=${result.accessToken}; path=/; SameSite=Lax; max-age=900`;
        }

        setState("success");
        const returnTo = result.returnTo || searchParams.get("returnTo") || "/dashboard";
        router.push(returnTo);
      } catch (err) {
        console.error("OAuth callback error:", err);
        setError("Unerwarteter Fehler beim Anmelden");
        setState("error");
      }
    }

    handleCallback();
  }, [searchParams, provider, router]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-md w-full text-center">
        {state === "loading" || state === "processing" ? (
          <>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-6 h-6 text-blue-600 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-labelledby="loading-icon-title"
              >
                <title id="loading-icon-title">Wird geladen</title>
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-800 mb-2">
              {state === "loading" ? "Anmeldung wird verarbeitet..." : "Daten werden übernommen..."}
            </h2>
            <p className="text-sm text-gray-500">Bitte warten Sie einen Moment.</p>
          </>
        ) : state === "success" ? (
          <>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-6 h-6 text-green-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-labelledby="success-icon-title"
              >
                <title id="success-icon-title">Erfolgreich</title>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Erfolgreich angemeldet</h2>
            <p className="text-sm text-gray-500">Sie werden weitergeleitet...</p>
          </>
        ) : (
          <>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-6 h-6 text-red-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-labelledby="error-icon-title"
              >
                <title id="error-icon-title">Fehler</title>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Fehler bei der Anmeldung</h2>
            {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              Zur Anmeldung
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-md w-full text-center">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">
              Anmeldung wird verarbeitet...
            </h2>
            <p className="text-sm text-gray-500">Bitte warten Sie einen Moment.</p>
          </div>
        </div>
      }
    >
      <OAuthCallbackContent />
    </Suspense>
  );
}
