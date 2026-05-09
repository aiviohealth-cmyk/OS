-- GRAAAAAA-814: CSV/XLS Import — data_import_sessions + data_import_rows

CREATE TYPE "public"."import_session_status" AS ENUM(
  'pending',
  'mapping',
  'confirmed',
  'cancelled'
);--> statement-breakpoint

CREATE TYPE "public"."import_row_status" AS ENUM(
  'pending',
  'ok',
  'error',
  'skipped'
);--> statement-breakpoint

CREATE TYPE "public"."import_entity_type" AS ENUM(
  'patient',
  'staff'
);--> statement-breakpoint

CREATE TABLE "data_import_sessions" (
  "id"              text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"       text NOT NULL,
  "entity_type"     "import_entity_type" NOT NULL,
  "status"          "import_session_status" NOT NULL DEFAULT 'pending',
  "file_name"       text NOT NULL,
  "headers"         text[] DEFAULT '{}',
  "column_mapping"  jsonb DEFAULT '{}',
  "total_rows"      integer NOT NULL DEFAULT 0,
  "imported_rows"   integer NOT NULL DEFAULT 0,
  "error_rows"      integer NOT NULL DEFAULT 0,
  "skipped_rows"    integer NOT NULL DEFAULT 0,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "data_import_sessions"
  ADD CONSTRAINT data_import_sessions_tenant_id_fk
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint

CREATE INDEX "idx_data_import_sessions_tenant" ON "data_import_sessions" ("tenant_id");--> statement-breakpoint

CREATE TABLE "data_import_rows" (
  "id"                text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id"         text NOT NULL,
  "session_id"        text NOT NULL,
  "row_index"         integer NOT NULL,
  "raw_data"          jsonb NOT NULL DEFAULT '{}',
  "mapped_data"       jsonb DEFAULT '{}',
  "status"            "import_row_status" NOT NULL DEFAULT 'pending',
  "error"             text,
  "created_entity_id" text,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "data_import_rows"
  ADD CONSTRAINT data_import_rows_tenant_id_fk
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint

ALTER TABLE "data_import_rows"
  ADD CONSTRAINT data_import_rows_session_id_fk
  FOREIGN KEY ("session_id") REFERENCES "data_import_sessions"("id") ON DELETE cascade;--> statement-breakpoint

CREATE INDEX "idx_data_import_rows_session" ON "data_import_rows" ("session_id");--> statement-breakpoint

-- Row-level security
ALTER TABLE "data_import_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "data_import_rows" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
