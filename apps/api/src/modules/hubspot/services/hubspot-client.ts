const HUBSPOT_API_URL = "https://api.hubapi.com/crm/v3/objects/contacts";
const MAX_RETRIES = 3;
const RETRY_BASE_MS = 1000;

interface ContactProperties {
  firstname: string;
  lastname: string;
  email: string;
  phone?: string;
  hs_lead_status: string;
  lead_source: string;
}

async function postContactWithRetry(
  properties: ContactProperties,
  attempt: number = 0
): Promise<void> {
  const apiKey = process.env["HUBSPOT_API_KEY"];
  if (!apiKey) return;

  const res = await fetch(HUBSPOT_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ properties }),
  });

  if (res.ok) return;

  // 409 = contact already exists — not an error worth retrying
  if (res.status === 409) return;

  if (attempt < MAX_RETRIES - 1) {
    const delay = RETRY_BASE_MS * 2 ** attempt;
    await new Promise((r) => setTimeout(r, delay));
    return postContactWithRetry(properties, attempt + 1);
  }

  const body = await res.text().catch(() => "(unreadable)");
  throw new Error(
    `HubSpot contact creation failed after ${MAX_RETRIES} attempts: ${res.status} ${body}`
  );
}

/**
 * Fire-and-forget: creates a HubSpot contact for a new signup.
 * Errors are logged but never propagated — signup flow is never blocked.
 */
export function createHubSpotContact(params: {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}): void {
  if (!process.env["HUBSPOT_API_KEY"]) return;

  postContactWithRetry({
    firstname: params.firstName,
    lastname: params.lastName,
    email: params.email,
    ...(params.phone ? { phone: params.phone } : {}),
    hs_lead_status: "NEW",
    lead_source: "Website Signup",
  }).catch((err) => {
    console.error("[HubSpot] Failed to create contact:", err?.message ?? err);
  });
}
