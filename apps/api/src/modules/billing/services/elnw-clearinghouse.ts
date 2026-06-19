// @ts-nocheck

export interface SubmissionResult {
  /** nCara-assigned reference ID for status polling. */
  referenceId: string;
  /** Initial status returned by the clearinghouse. */
  status: "pending" | "accepted" | "rejected";
  /** Human-readable message (optional). */
  message?: string;
}

export interface SubmissionStatus {
  referenceId: string;
  status: "pending" | "accepted" | "rejected" | "timeout";
  message?: string;
  /** ISO timestamp of the last clearinghouse status update. */
  updatedAt?: string;
}

export interface IElnwClearinghouse {
  /**
   * Submit an eLNW XML document to the clearinghouse.
   * Returns a reference ID for subsequent status polling.
   */
  submitElnw(
    xml: string,
    metadata: {
      leistungserbringerIk: string;
      kostentraegerIk: string;
      versichertenNummer: string;
      leistungszeitraumVon: string;
      leistungszeitraumBis: string;
    }
  ): Promise<SubmissionResult>;

  /** Poll the clearinghouse for the current status of a submission. */
  getStatus(referenceId: string): Promise<SubmissionStatus>;
}

const MAX_RETRIES = 4;
const BASE_DELAY_MS = 500;

async function withExponentialBackoff<T>(fn: () => Promise<T>): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt++;
      if (attempt >= MAX_RETRIES) throw err;
      const delay = BASE_DELAY_MS * 2 ** (attempt - 1) + Math.random() * 100;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

/**
 * nCara Solutions Cloud connector (DEPRECATED).
 *
 * Architecture (from ADR GRAAAAAA-761):
 *   AIvio → nCara REST/XML API → nCara KIM/TI → Pflegekassen
 *
 * nCara is §105-zertifiziert and handles the KIM transport layer on behalf of AIvio.
 * Sandbox base URL: https://sandbox.ncara.de/api/v1
 * Production base URL: https://api.ncara.de/api/v1
 *
 * @deprecated nCara is deprecated in favor of arvato Systems (TI KIM). See GRAAAAAA-908.
 */
export class NClearinghouseConnector implements IElnwClearinghouse {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly clientId: string;

  constructor(opts: { baseUrl: string; apiKey: string; clientId: string }) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.apiKey = opts.apiKey;
    this.clientId = opts.clientId;
  }

  async submitElnw(
    xml: string,
    metadata: {
      leistungserbringerIk: string;
      kostentraegerIk: string;
      versichertenNummer: string;
      leistungszeitraumVon: string;
      leistungszeitraumBis: string;
    }
  ): Promise<SubmissionResult> {
    return withExponentialBackoff(async () => {
      const res = await fetch(`${this.baseUrl}/submissions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/xml",
          "X-API-Key": this.apiKey,
          "X-Client-Id": this.clientId,
          "X-Leistungserbringer-IK": metadata.leistungserbringerIk,
          "X-Kostentraeger-IK": metadata.kostentraegerIk,
          "X-Versicherten-Nummer": metadata.versichertenNummer,
          "X-Leistungszeitraum-Von": metadata.leistungszeitraumVon,
          "X-Leistungszeitraum-Bis": metadata.leistungszeitraumBis,
        },
        body: xml,
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`nCara submission failed (HTTP ${res.status}): ${body}`);
      }

      const data = (await res.json()) as {
        referenceId: string;
        status: "pending" | "accepted" | "rejected";
        message?: string;
      };

      return {
        referenceId: data.referenceId,
        status: data.status,
        message: data.message,
      };
    });
  }

  async getStatus(referenceId: string): Promise<SubmissionStatus> {
    return withExponentialBackoff(async () => {
      const res = await fetch(`${this.baseUrl}/submissions/${encodeURIComponent(referenceId)}`, {
        method: "GET",
        headers: {
          "X-API-Key": this.apiKey,
          "X-Client-Id": this.clientId,
        },
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`nCara status check failed (HTTP ${res.status}): ${body}`);
      }

      const data = (await res.json()) as {
        referenceId: string;
        status: "pending" | "accepted" | "rejected" | "timeout";
        message?: string;
        updatedAt?: string;
      };

      return {
        referenceId: data.referenceId,
        status: data.status,
        message: data.message,
        updatedAt: data.updatedAt,
      };
    });
  }
}

/**
 * arvato Systems TI KIM connector (Phase 1).
 *
 * Architecture:
 *   AIvio → arvato TI KIM API → KIM/TI → Pflegekassen
 *
 * arvato Systems is §105-zertifiziert and handles the KIM transport layer on behalf of AIvio.
 * This is a skeleton implementation awaiting sandbox credentials (GRAAAAAA-912).
 *
 * @see GRAAAAAA-908 (ADR for arvato decision)
 * @see GRAAAAAA-912 (Sandbox credentials tracking)
 */
export class ArvatoClearinghouseAdapter implements IElnwClearinghouse {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(opts: { baseUrl: string; apiKey: string }) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, "");
    this.apiKey = opts.apiKey;
  }

  async submitElnw(
    xml: string,
    metadata: {
      leistungserbringerIk: string;
      kostentraegerIk: string;
      versichertenNummer: string;
      leistungszeitraumVon: string;
      leistungszeitraumBis: string;
    }
  ): Promise<SubmissionResult> {
    return withExponentialBackoff(async () => {
      const res = await fetch(`${this.baseUrl}/submissions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/xml",
          "X-API-Key": this.apiKey,
          "X-Leistungserbringer-IK": metadata.leistungserbringerIk,
          "X-Kostentraeger-IK": metadata.kostentraegerIk,
          "X-Versicherten-Nummer": metadata.versichertenNummer,
          "X-Leistungszeitraum-Von": metadata.leistungszeitraumVon,
          "X-Leistungszeitraum-Bis": metadata.leistungszeitraumBis,
        },
        body: xml,
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`arvato submission failed (HTTP ${res.status}): ${body}`);
      }

      const data = (await res.json()) as {
        referenceId: string;
        status: "pending" | "accepted" | "rejected";
        message?: string;
      };

      return {
        referenceId: data.referenceId,
        status: data.status,
        message: data.message,
      };
    });
  }

  async getStatus(referenceId: string): Promise<SubmissionStatus> {
    return withExponentialBackoff(async () => {
      const res = await fetch(`${this.baseUrl}/submissions/${encodeURIComponent(referenceId)}`, {
        method: "GET",
        headers: {
          "X-API-Key": this.apiKey,
        },
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`arvato status check failed (HTTP ${res.status}): ${body}`);
      }

      const data = (await res.json()) as {
        referenceId: string;
        status: "pending" | "accepted" | "rejected" | "timeout";
        message?: string;
        updatedAt?: string;
      };

      return {
        referenceId: data.referenceId,
        status: data.status,
        message: data.message,
        updatedAt: data.updatedAt,
      };
    });
  }
}

/**
 * Sandbox stub used in tests and when no credentials are configured.
 * Simulates deterministic acceptance after the first poll.
 */
export class StubElnwClearinghouse implements IElnwClearinghouse {
  private submissions = new Map<string, { pollCount: number }>();

  async submitElnw(_xml: string): Promise<SubmissionResult> {
    const referenceId = `STUB-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    this.submissions.set(referenceId, { pollCount: 0 });
    return { referenceId, status: "pending" };
  }

  async getStatus(referenceId: string): Promise<SubmissionStatus> {
    const entry = this.submissions.get(referenceId);
    if (!entry) {
      return {
        referenceId,
        status: "rejected",
        message: "Unknown reference ID",
      };
    }
    entry.pollCount++;
    const status = entry.pollCount >= 2 ? "accepted" : "pending";
    return { referenceId, status };
  }
}

function buildConnector(): IElnwClearinghouse {
  const provider = process.env.ELNW_PROVIDER ?? "arvato";

  if (provider === "arvato") {
    const apiKey = process.env.ARVATO_TI_KIM_API_KEY;
    const baseUrl =
      process.env.ARVATO_TI_KIM_API_URL ??
      (process.env.NODE_ENV === "production"
        ? "https://ti-kim.arvato-systems.de/api/v1"
        : "https://sandbox-ti-kim.arvato-systems.de/api/v1");

    if (!apiKey) {
      console.warn("[eLNW] ARVATO_TI_KIM_API_KEY not set — using stub clearinghouse");
      return new StubElnwClearinghouse();
    }

    return new ArvatoClearinghouseAdapter({ baseUrl, apiKey });
  }

  if (provider === "ncara") {
    console.warn(
      "[eLNW] ELNW_PROVIDER=ncara is deprecated. Switch to ELNW_PROVIDER=arvato. See GRAAAAAA-908."
    );
    const apiKey = process.env.NCARA_API_KEY;
    const clientId = process.env.NCARA_CLIENT_ID;
    const baseUrl =
      process.env.NCARA_BASE_URL ??
      (process.env.NODE_ENV === "production"
        ? "https://api.ncara.de/api/v1"
        : "https://sandbox.ncara.de/api/v1");

    if (!apiKey || !clientId) {
      console.warn("[eLNW] NCARA_API_KEY or NCARA_CLIENT_ID not set — using stub clearinghouse");
      return new StubElnwClearinghouse();
    }

    return new NClearinghouseConnector({ baseUrl, apiKey, clientId });
  }

  console.warn("[eLNW] Unknown ELNW_PROVIDER, defaulting to stub");
  return new StubElnwClearinghouse();
}

export const elnwClearinghouse: IElnwClearinghouse = buildConnector();
