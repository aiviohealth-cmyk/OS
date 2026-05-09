import { randomUUID } from "node:crypto";
import { db, onboardingSessions, eq } from "@aivio/db";

export interface Stage1Input {
  name: string;
  address: string;
  phone?: string;
  placeId?: string;
  email: string;
}

export interface Stage1Result {
  sessionId: string;
  onboardingToken: string;
}

export async function createStage1Session(
  input: Stage1Input,
  signToken: (payload: object, opts: { expiresIn: string }) => string,
): Promise<Stage1Result> {
  const jti = randomUUID();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const inserted = await db
    .insert(onboardingSessions)
    .values({
      tokenJti: jti,
      name: input.name,
      address: input.address,
      phone: input.phone ?? null,
      placeId: input.placeId ?? null,
      email: input.email,
      expiresAt,
    } as any)
    .returning({ id: onboardingSessions.id });

  const sessionId = inserted[0]!.id;

  const token = signToken(
    { sub: sessionId, jti, purpose: "onboarding_session" },
    { expiresIn: "24h" },
  );

  return { sessionId, onboardingToken: token };
}

export async function getOnboardingSession(sessionId: string) {
  const rows = await db
    .select()
    .from(onboardingSessions)
    .where(eq(onboardingSessions.id, sessionId))
    .limit(1);
  return rows[0] ?? null;
}
