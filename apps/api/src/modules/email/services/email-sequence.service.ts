// @ts-nocheck
import { createHmac, randomBytes } from "node:crypto";
import { db } from "@aivio/db";
import {
  users,
  emailSequenceEnrollments,
  emailSequenceLogs,
  emailPreferences,
} from "@aivio/db";
import { eq, and, inArray } from "@aivio/db";
import { EventsService } from "../../events/service.js";
import { EventTypes } from "../../events/types.js";
import {
  VOICE_DOCUMENTATION_SEQUENCE_ID,
  VOICE_DOCUMENTATION_SEQUENCE,
  CAMPAIGN_ID,
  computeSendAt,
} from "../../../email/voice-documentation-sequence.config.js";

const eventsService = new EventsService();

// HMAC-SHA256 token secret for unsubscribe + tracking tokens.
// Must be set in env: EMAIL_TOKEN_SECRET
function getTokenSecret(): string {
  const secret = process.env["EMAIL_TOKEN_SECRET"];
  if (!secret) throw new Error("EMAIL_TOKEN_SECRET is required");
  return secret;
}

export interface TrackingTokenPayload {
  userId: string;
  sequenceId: string;
  emailId: string;
  day: number;
  type: "open" | "click" | "unsubscribe";
  nonce: string;
}

export class EmailSequenceService {
  // Enroll a newly signed-up user into the voice documentation sequence.
  // Called from the auth module after user_signed_up event fires.
  async enrollUser(userId: string, userCreatedAt: Date): Promise<void> {
    // Idempotent: skip if already enrolled
    const existing = await db
      .select({ id: emailSequenceEnrollments.id })
      .from(emailSequenceEnrollments)
      .where(
        and(
          eq(emailSequenceEnrollments.userId, userId),
          eq(
            emailSequenceEnrollments.sequenceId,
            VOICE_DOCUMENTATION_SEQUENCE_ID,
          ),
        ),
      )
      .limit(1);

    if (existing.length > 0) return;

    const [enrollment] = await db
      .insert(emailSequenceEnrollments)
      .values({
        userId,
        sequenceId: VOICE_DOCUMENTATION_SEQUENCE_ID,
        status: "active",
      } as any)
      .returning();

    // Schedule all 3 emails (days 3, 5, 7)
    const logRows = VOICE_DOCUMENTATION_SEQUENCE.map((entry) => ({
      enrollmentId: enrollment.id,
      userId,
      sequenceId: VOICE_DOCUMENTATION_SEQUENCE_ID,
      emailId: entry.emailId,
      sequenceDay: entry.day,
      scheduledAt: computeSendAt(userCreatedAt, entry.day),
      status: "scheduled" as const,
      isTestSend: false,
      trackingToken: this.generateTrackingToken({
        userId,
        sequenceId: VOICE_DOCUMENTATION_SEQUENCE_ID,
        emailId: entry.emailId,
        day: entry.day,
        type: "open",
        nonce: randomBytes(8).toString("hex"),
      }),
    }));

    await db.insert(emailSequenceLogs).values(logRows as any);
  }

  // Unsubscribe a user from a specific sequence (or all sequences).
  // Idempotent: subsequent calls return without error.
  async unsubscribe(userId: string, sequenceId: string): Promise<void> {
    const now = new Date();

    // Mark the enrollment as unsubscribed
    await db
      .update(emailSequenceEnrollments)
      .set({ status: "unsubscribed", unsubscribedAt: now } as any)
      .where(
        and(
          eq(emailSequenceEnrollments.userId, userId),
          eq(emailSequenceEnrollments.sequenceId, sequenceId),
        ),
      );

    // Suppress all remaining scheduled emails in this sequence
    const pending = await db
      .select({ id: emailSequenceLogs.id })
      .from(emailSequenceLogs)
      .where(
        and(
          eq(emailSequenceLogs.userId, userId),
          eq(emailSequenceLogs.sequenceId, sequenceId),
          eq(emailSequenceLogs.status, "scheduled"),
        ),
      );

    if (pending.length > 0) {
      await db
        .update(emailSequenceLogs)
        .set({ status: "suppressed" } as any)
        .where(
          inArray(
            emailSequenceLogs.id,
            pending.map((r) => r.id),
          ),
        );
    }

    // Upsert email preferences record
    const existing = await db
      .select({ id: emailPreferences.id })
      .from(emailPreferences)
      .where(eq(emailPreferences.userId, userId))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(emailPreferences).values({
        userId,
        unsubscribedAll: false,
        unsubscribedAt: now,
      } as any);
    } else {
      await db
        .update(emailPreferences)
        .set({ unsubscribedAt: now, updatedAt: now } as any)
        .where(eq(emailPreferences.userId, userId));
    }
  }

  // Check whether a user has unsubscribed from a sequence.
  async isUnsubscribed(userId: string, sequenceId: string): Promise<boolean> {
    const [enrollment] = await db
      .select({ status: emailSequenceEnrollments.status })
      .from(emailSequenceEnrollments)
      .where(
        and(
          eq(emailSequenceEnrollments.userId, userId),
          eq(emailSequenceEnrollments.sequenceId, sequenceId),
        ),
      )
      .limit(1);

    return enrollment?.status === "unsubscribed";
  }

  // Fire voice_activation_email_sent analytics event.
  async trackEmailSent(
    userId: string,
    day: number,
    emailType: string,
    isTestSend = false,
  ): Promise<void> {
    const entry = VOICE_DOCUMENTATION_SEQUENCE.find((e) => e.day === day);
    if (!entry) return;

    await eventsService.track({
      eventType: EventTypes.VOICE_ACTIVATION_EMAIL_SENT,
      userId,
      source: "server",
      properties: {
        email_sequence_day: day,
        email_type: emailType,
        email_id: entry.emailId,
        template_version: "1.0",
        subject_line: entry.subject,
        is_test_send: isTestSend,
        campaign_id: CAMPAIGN_ID,
      },
    });

    // Mark log row as sent
    await db
      .update(emailSequenceLogs)
      .set({ status: "sent", sentAt: new Date() } as any)
      .where(
        and(
          eq(emailSequenceLogs.userId, userId),
          eq(emailSequenceLogs.sequenceId, VOICE_DOCUMENTATION_SEQUENCE_ID),
          eq(emailSequenceLogs.emailId, entry.emailId),
          eq(emailSequenceLogs.status, "scheduled"),
        ),
      );
  }

  // Generate an HMAC-signed tracking token embedding metadata.
  generateTrackingToken(payload: TrackingTokenPayload): string {
    const data = JSON.stringify(payload);
    const b64 = Buffer.from(data).toString("base64url");
    const sig = createHmac("sha256", getTokenSecret())
      .update(b64)
      .digest("base64url");
    return `${b64}.${sig}`;
  }

  // Verify and decode a tracking token. Returns null if invalid/tampered.
  verifyTrackingToken(token: string): TrackingTokenPayload | null {
    const [b64, sig] = token.split(".");
    if (!b64 || !sig) return null;

    const expected = createHmac("sha256", getTokenSecret())
      .update(b64)
      .digest("base64url");
    if (expected !== sig) return null;

    try {
      return JSON.parse(
        Buffer.from(b64, "base64url").toString("utf8"),
      ) as TrackingTokenPayload;
    } catch {
      return null;
    }
  }

  // Generate an unsubscribe token (HMAC-signed, encodes userId + sequenceId).
  generateUnsubscribeToken(userId: string, sequenceId: string): string {
    return this.generateTrackingToken({
      userId,
      sequenceId,
      emailId: "",
      day: 0,
      type: "unsubscribe",
      nonce: randomBytes(8).toString("hex"),
    });
  }

  async getUserById(userId: string) {
    const [user] = await db
      .select({ id: users.id, email: users.email, createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return user ?? null;
  }
}
