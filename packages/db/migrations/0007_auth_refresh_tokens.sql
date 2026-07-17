-- Create refresh_tokens table
CREATE TABLE IF NOT EXISTS "refresh_tokens" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"token" text NOT NULL UNIQUE,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade
);--> statement-breakpoint

-- Create index on token for faster lookups
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "refresh_tokens_token_idx" ON "refresh_tokens" ("token");--> statement-breakpoint

-- Create index on user_id for cleanup queries
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "refresh_tokens_user_id_idx" ON "refresh_tokens" ("user_id");--> statement-breakpoint

-- Create index on expires_at for cleanup of expired tokens
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "refresh_tokens_expires_at_idx" ON "refresh_tokens" ("expires_at");
