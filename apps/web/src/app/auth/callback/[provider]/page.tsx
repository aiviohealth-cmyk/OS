"use client";

import { setStoredUser } from "@/lib/auth";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Loader2, CircleCheck, CircleX } from "@/components/icons/lucide-compat";
import styles from "./callback.module.css";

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
    <div className={styles["callback-root"]}>
      <div className={styles["callback-card"]}>
        {state === "loading" || state === "processing" ? (
          <>
            <div className={styles["icon-wrap"]}>
              <Loader2 className={styles["icon-spinner"]} />
            </div>
            <h2 className={styles["title"]}>
              {state === "loading" ? "Anmeldung wird verarbeitet..." : "Daten werden übernommen..."}
            </h2>
            <p className={styles["description"]}>Bitte warten Sie einen Moment.</p>
          </>
        ) : state === "success" ? (
          <>
            <div className={styles["icon-wrap-success"]}>
              <CircleCheck className={styles["icon-success"]} />
            </div>
            <h2 className={styles["title"]}>Erfolgreich angemeldet</h2>
            <p className={styles["description"]}>Sie werden weitergeleitet...</p>
          </>
        ) : (
          <>
            <div className={styles["icon-wrap-error"]}>
              <CircleX className={styles["icon-error"]} />
            </div>
            <h2 className={styles["title"]}>Fehler bei der Anmeldung</h2>
            {error && <p className={styles["error-text"]}>{error}</p>}
            <button
              type="button"
              onClick={() => router.push("/login")}
              className={styles["btn-primary"]}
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
        <div className={styles["callback-root"]}>
          <div className={styles["callback-card"]}>
            <div className={styles["icon-wrap"]}>
              <Loader2 className={styles["icon-spinner"]} />
            </div>
            <h2 className={styles["title"]}>Anmeldung wird verarbeitet...</h2>
            <p className={styles["description"]}>Bitte warten Sie einen Moment.</p>
          </div>
        </div>
      }
    >
      <OAuthCallbackContent />
    </Suspense>
  );
}
