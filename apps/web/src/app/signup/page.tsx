import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import type { Metadata } from "next";
import { Suspense } from "react";
import SignupForm from "./SignupForm";
import styles from "./signup-page.module.css";
import { Lock, MapPin, Shield } from "@/components/icons/lucide-compat";

export const metadata: Metadata = {
  title: "Registrieren – Orai care",
};

export default function SignupPage() {
  return (
    <div className={styles["signup-root"]}>
      {/* Aurora Background */}
      <div className={styles["aurora-bg"]} />
      <div className={styles["aurora-veil"]} />
      <div className={styles["aurora-grain"]} />

      {/* Hero Panel (Left) */}
      <div className={styles["hero-panel"]}>
        <div className={styles["content-wrapper"]}>
          <div className={styles["hero-stack"]}>
            <div className={styles["brand-block"]}>
              {/* AtmenderRing */}
              <div className={styles["ring-host"]}>
                <AtmenderRing size="xl" darkCore />
              </div>

              {/* Wordmark - white on dark (board wordmark with O, stacked layout needs mit-O variant) */}
              <img
                src="/logo/orai-care-wordmark-board-dark.svg"
                alt="Orai care"
                className={styles["brand-wordmark"]}
              />

              {/* Tagline */}
              <p className={styles["brand-tagline"]}>AI-Native Cloud-Software</p>
            </div>

            {/* Trust Row */}
            <div className={styles["trust-row"]}>
              <div className={styles["trust-item"]}>
                <Shield />
                <span>DSGVO</span>
              </div>
              <div className={styles["trust-dot"]} />
              <div className={styles["trust-item"]}>
                <Lock />
                <span>Hosting DE</span>
              </div>
              <div className={styles["trust-dot"]} />
              <div className={styles["trust-item"]}>
                <MapPin />
                <span>SSL/TLS</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Panel (Right) */}
      <div className={styles["auth-panel"]}>
        <div className={styles["auth-card-wrapper"]}>
          <Suspense
            fallback={
              <div className="h-64 bg-white/5 rounded-2xl border border-white/10 animate-pulse" />
            }
          >
            <SignupForm />
          </Suspense>
        </div>

        {/* Footer */}
        <div className={styles["login-footer"]}>© 2026 Orai GmbH · Berlin · v1.4.2</div>
      </div>
    </div>
  );
}
