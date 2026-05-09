import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { db } from "@aivio/db";
import { emailSequenceLogs, emailSequenceEnrollments, users } from "@aivio/db";
import { eq, and, lte } from "@aivio/db";

const MAX_RETRIES = 3;
import { sendSequenceEmail } from "../../../lib/mailer.js";
import { EmailSequenceService } from "./email-sequence.service.js";
import {
  VOICE_DOCUMENTATION_SEQUENCE,
  VOICE_DOCUMENTATION_SEQUENCE_ID,
} from "../../../email/voice-documentation-sequence.config.js";

const sequenceService = new EmailSequenceService();

const TEMPLATE_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../templates/voice-documentation",
);

// Loaded once at module level; small files, safe to cache.
const TEMPLATES: Record<number, string> = {
  3: readFileSync(join(TEMPLATE_DIR, "day-3.html"), "utf8"),
  5: readFileSync(join(TEMPLATE_DIR, "day-5.html"), "utf8"),
  7: readFileSync(join(TEMPLATE_DIR, "day-7.html"), "utf8"),
};

function getApiUrl(): string {
  return process.env["API_URL"] ?? "https://api.aivio.health";
}

function buildTemplateHtml(
  userId: string,
  day: number,
  openToken: string,
  unsubToken: string,
  ctaDestination: string,
): string {
  const template = TEMPLATES[day];
  if (!template) throw new Error(`No template for sequence day ${day}`);

  const apiUrl = getApiUrl();

  const clickToken = sequenceService.generateTrackingToken({
    userId,
    sequenceId: VOICE_DOCUMENTATION_SEQUENCE_ID,
    emailId: `voice_activation_day${day}`,
    day,
    type: "click",
    nonce: randomBytes(8).toString("hex"),
  });

  const trackingPixelUrl = `${apiUrl}/api/email/track/open?token=${encodeURIComponent(openToken)}`;
  const ctaUrl = `${apiUrl}/api/email/track/click?token=${encodeURIComponent(clickToken)}&url=${encodeURIComponent(ctaDestination)}`;
  const unsubscribeUrl = `${apiUrl}/api/email/unsubscribe/confirm?token=${encodeURIComponent(unsubToken)}`;

  return template
    .replace(/\{\{TRACKING_PIXEL_URL\}\}/g, trackingPixelUrl)
    .replace(/\{\{CTA_URL\}\}/g, ctaUrl)
    .replace(/\{\{UNSUBSCRIBE_URL\}\}/g, unsubscribeUrl);
}

export interface DispatchResult {
  sent: number;
  failed: number;
  skipped: number;
}

export class EmailDispatchService {
  // Find all scheduled email logs that are past due and not suppressed.
  // Sends them, then marks each row as sent or failed.
  // Called from cron every minute.
  async dispatchDueEmails(): Promise<DispatchResult> {
    const now = new Date();

    // Fetch due log rows joined to active enrollments (unsubscribed users are excluded
    // because their pending rows are already suppressed in emailSequenceService.unsubscribe).
    const dueLogs = await db
      .select({
        logId: emailSequenceLogs.id,
        userId: emailSequenceLogs.userId,
        emailId: emailSequenceLogs.emailId,
        sequenceDay: emailSequenceLogs.sequenceDay,
        trackingToken: emailSequenceLogs.trackingToken,
        retryCount: emailSequenceLogs.retryCount,
        isTestSend: emailSequenceLogs.isTestSend,
        enrollmentStatus: emailSequenceEnrollments.status,
      })
      .from(emailSequenceLogs)
      .innerJoin(
        emailSequenceEnrollments,
        eq(emailSequenceLogs.enrollmentId, emailSequenceEnrollments.id),
      )
      .where(
        and(
          eq(emailSequenceLogs.status, "scheduled"),
          lte(emailSequenceLogs.scheduledAt, now),
          eq(emailSequenceEnrollments.status, "active"),
        ),
      )
      .limit(50); // process at most 50 per tick to keep latency low

    const result: DispatchResult = { sent: 0, failed: 0, skipped: 0 };

    for (const log of dueLogs) {
      try {
        // Fetch user email (PII — never logged)
        const user = await sequenceService.getUserById(log.userId);
        if (!user?.email) {
          // No email address — suppress so we don't retry forever
          await db
            .update(emailSequenceLogs)
            .set({ status: "suppressed" as const } as any)
            .where(eq(emailSequenceLogs.id, log.logId));
          result.skipped++;
          continue;
        }

        const sequenceEntry = VOICE_DOCUMENTATION_SEQUENCE.find(
          (e) => e.day === log.sequenceDay,
        );
        if (!sequenceEntry) {
          result.skipped++;
          continue;
        }

        const openToken = log.trackingToken ?? "";
        const unsubToken = sequenceService.generateUnsubscribeToken(
          log.userId,
          VOICE_DOCUMENTATION_SEQUENCE_ID,
        );

        const html = buildTemplateHtml(
          log.userId,
          log.sequenceDay,
          openToken,
          unsubToken,
          sequenceEntry.utmCampaign
            ? `https://aivio.health${getCtaPath(log.sequenceDay)}`
            : "https://aivio.health",
        );

        await sendSequenceEmail({
          to: user.email,
          subject: sequenceEntry.subject,
          html,
        });

        // Mark sent + fire analytics event
        await sequenceService.trackEmailSent(
          log.userId,
          log.sequenceDay,
          sequenceEntry.emailType,
          log.isTestSend,
        );

        result.sent++;
      } catch (err) {
        const newRetryCount = (log.retryCount ?? 0) + 1;
        // Suppress after MAX_RETRIES to prevent infinite retries on permanently undeliverable addresses
        const nextStatus =
          newRetryCount >= MAX_RETRIES
            ? ("suppressed" as const)
            : ("scheduled" as const);
        await db
          .update(emailSequenceLogs)
          .set({ status: nextStatus, retryCount: newRetryCount } as any)
          .where(eq(emailSequenceLogs.id, log.logId));
        result.failed++;
      }
    }

    return result;
  }

  // Force-send a specific sequence day to an override address for staging tests.
  async sendTestEmail(opts: {
    userId: string;
    day: number;
    toOverride?: string;
  }): Promise<void> {
    const sequenceEntry = VOICE_DOCUMENTATION_SEQUENCE.find(
      (e) => e.day === opts.day,
    );
    if (!sequenceEntry) throw new Error(`Unknown sequence day: ${opts.day}`);

    const user = await sequenceService.getUserById(opts.userId);
    if (!user) throw new Error("User not found");

    const toAddress = opts.toOverride ?? user.email;

    const openToken = sequenceService.generateTrackingToken({
      userId: opts.userId,
      sequenceId: VOICE_DOCUMENTATION_SEQUENCE_ID,
      emailId: sequenceEntry.emailId,
      day: opts.day,
      type: "open",
      nonce: randomBytes(8).toString("hex"),
    });

    const unsubToken = sequenceService.generateUnsubscribeToken(
      opts.userId,
      VOICE_DOCUMENTATION_SEQUENCE_ID,
    );

    const html = buildTemplateHtml(
      opts.userId,
      opts.day,
      openToken,
      unsubToken,
      getCtaDestination(opts.day),
    );

    await sendSequenceEmail({
      to: toAddress,
      subject: `[TEST] ${sequenceEntry.subject}`,
      html,
    });

    await sequenceService.trackEmailSent(
      opts.userId,
      opts.day,
      sequenceEntry.emailType,
      true,
    );
  }
}

function getCtaPath(day: number): string {
  switch (day) {
    case 3:
      return "/voice-demo?utm_source=email&utm_medium=activation&utm_campaign=voice_day3&utm_content=video_cta";
    case 5:
      return "/case-study-anja?utm_source=email&utm_medium=activation&utm_campaign=voice_day5&utm_content=casestudy_cta";
    case 7:
      return "/app/settings/voice-documentation?utm_source=email&utm_medium=activation&utm_campaign=voice_day7&utm_content=activate_cta";
    default:
      return "/";
  }
}

function getCtaDestination(day: number): string {
  return `https://aivio.health${getCtaPath(day)}`;
}
