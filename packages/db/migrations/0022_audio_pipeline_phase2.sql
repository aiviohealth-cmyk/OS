-- Audio Pipeline Phase 2 — migration 0022
-- Adds speaker diarization fields and fall detection to voice_transcriptions.
-- These columns support the on-device Whisper-small + pyannote.audio pipeline
-- where only structured text (never audio) is sent to the backend.

ALTER TABLE "voice_transcriptions"
  ADD COLUMN IF NOT EXISTS "caregiver_transcript" text,
  ADD COLUMN IF NOT EXISTS "speaker_segments" jsonb,
  ADD COLUMN IF NOT EXISTS "caregiver_speaker" text,
  ADD COLUMN IF NOT EXISTS "fall_detected" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "audio_processing_metadata" jsonb;
--> statement-breakpoint

-- Index for fall detection queries (MDK audit, incident reporting)
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "voice_transcriptions_fall_detected_idx"
  ON "voice_transcriptions" ("tenant_id", "fall_detected")
  WHERE "fall_detected" = true;
--> statement-breakpoint

-- Index for tenant + status (most common query pattern)
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "voice_transcriptions_tenant_status_idx"
  ON "voice_transcriptions" ("tenant_id", "status");
