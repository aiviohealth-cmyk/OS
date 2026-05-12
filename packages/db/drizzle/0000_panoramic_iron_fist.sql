CREATE TYPE "public"."annex_action" AS ENUM('signed', 'revoked', 'acknowledged');--> statement-breakpoint
CREATE TYPE "public"."annex_type" AS ENUM('A', 'B', 'C', 'D');--> statement-breakpoint
CREATE TYPE "public"."bank_account_status" AS ENUM('active', 'disconnected', 'error');--> statement-breakpoint
CREATE TYPE "public"."billing_claim_status" AS ENUM('draft', 'validated', 'submitted', 'accepted', 'rejected', 'corrected');--> statement-breakpoint
CREATE TYPE "public"."billing_period_status" AS ENUM('open', 'closed', 'submitted', 'accepted', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."care_plan_status" AS ENUM('ACTIVE', 'EXPIRED', 'SUPERSEDED');--> statement-breakpoint
CREATE TYPE "public"."lp_status" AS ENUM('draft', 'approved');--> statement-breakpoint
CREATE TYPE "public"."check_event_type" AS ENUM('check_in', 'check_out');--> statement-breakpoint
CREATE TYPE "public"."frequency" AS ENUM('daily', 'weekly', 'as_needed');--> statement-breakpoint
CREATE TYPE "public"."contract_status" AS ENUM('active', 'suspended', 'terminated');--> statement-breakpoint
CREATE TYPE "public"."sgb_type" AS ENUM('XI', 'V', 'privat');--> statement-breakpoint
CREATE TYPE "public"."import_entity_type" AS ENUM('patient', 'staff');--> statement-breakpoint
CREATE TYPE "public"."import_row_status" AS ENUM('pending', 'ok', 'error', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."import_session_status" AS ENUM('pending', 'mapping', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."doc_status" AS ENUM('DRAFT', 'FINAL', 'CORRECTED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."doc_type" AS ENUM('SIS', 'CARE_PLAN', 'VISIT_NOTE', 'WOUND', 'MEDICATION', 'CUSTOM');--> statement-breakpoint
CREATE TYPE "public"."signature_document_type" AS ENUM('estimate', 'pflegevertrag', 'leistungsnachweis');--> statement-breakpoint
CREATE TYPE "public"."signer_role" AS ENUM('patient', 'guardian', 'staff', 'supervisor');--> statement-breakpoint
CREATE TYPE "public"."dunning_stage" AS ENUM('overdue', 'mahnung_1', 'mahnung_2', 'inkasso', 'abgeschrieben');--> statement-breakpoint
CREATE TYPE "public"."elnw_submission_status" AS ENUM('pending', 'accepted', 'rejected', 'timeout');--> statement-breakpoint
CREATE TYPE "public"."email_send_status" AS ENUM('scheduled', 'sent', 'suppressed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."email_sequence_status" AS ENUM('active', 'paused', 'completed', 'unsubscribed');--> statement-breakpoint
CREATE TYPE "public"."employee_document_type" AS ENUM('arbeitsvertrag', 'lohnabrechnung', 'zeugnis', 'zertifikat', 'sonstiges');--> statement-breakpoint
CREATE TYPE "public"."estimate_status" AS ENUM('draft', 'sent', 'accepted', 'rejected', 'expired');--> statement-breakpoint
CREATE TYPE "public"."leistungsart" AS ENUM('privatleistung', 'sgb_xi_grundpflege', 'sgb_xi_behandlungspflege', 'sgb_xi_hauswirtschaft');--> statement-breakpoint
CREATE TYPE "public"."unit_type" AS ENUM('stunde', 'einsatz', 'monat', 'einheit');--> statement-breakpoint
CREATE TYPE "public"."evo_status" AS ENUM('eingegangen', 'bearbeitet', 'abgerechnet', 'abgelaufen', 'storniert');--> statement-breakpoint
CREATE TYPE "public"."evo_verordnungstyp" AS ENUM('hilfsmittel', 'heilmittel', 'verbandsmittel', 'hkp');--> statement-breakpoint
CREATE TYPE "public"."expert_standard_type" AS ENUM('DEKUBITUS', 'STURZ', 'ERNAEHRUNG', 'SCHMERZ', 'KONTINENZ', 'WUNDEN');--> statement-breakpoint
CREATE TYPE "public"."risk_level" AS ENUM('LOW', 'MEDIUM', 'HIGH');--> statement-breakpoint
CREATE TYPE "public"."factoring_status" AS ENUM('assigned', 'paid_out', 'returned');--> statement-breakpoint
CREATE TYPE "public"."relationship_type" AS ENUM('legal_guardian', 'power_of_attorney', 'spouse', 'child', 'sibling', 'other_relative', 'friend', 'care_coordinator', 'court', 'chaplain', 'other');--> statement-breakpoint
CREATE TYPE "public"."invoice_status" AS ENUM('open', 'partial', 'paid', 'overdue', 'written_off', 'factored');--> statement-breakpoint
CREATE TYPE "public"."kostentraeger_type" AS ENUM('pflegekasse', 'krankenversicherung', 'sozialhilfe', 'privat');--> statement-breakpoint
CREATE TYPE "public"."sgb_type_lk" AS ENUM('XI', 'V');--> statement-breakpoint
CREATE TYPE "public"."leistungsnachweis_status" AS ENUM('pending', 'signed', 'billed');--> statement-breakpoint
CREATE TYPE "public"."leistungsplanung_status" AS ENUM('entwurf', 'freigegeben', 'in_abrechnung');--> statement-breakpoint
CREATE TYPE "public"."patient_document_type" AS ENUM('kv', 'arztbrief', 'bescheid', 'pflegeplanung', 'sonstiges');--> statement-breakpoint
CREATE TYPE "public"."patient_status" AS ENUM('active', 'inactive', 'deceased');--> statement-breakpoint
CREATE TYPE "public"."pflege_grad" AS ENUM('pg0', 'pg1', 'pg2', 'pg3', 'pg4', 'pg5');--> statement-breakpoint
CREATE TYPE "public"."match_type" AS ENUM('automatic', 'manual');--> statement-breakpoint
CREATE TYPE "public"."payment_match_status" AS ENUM('unmatched', 'matched', 'partial');--> statement-breakpoint
CREATE TYPE "public"."payment_source" AS ENUM('manual', 'open_banking');--> statement-breakpoint
CREATE TYPE "public"."pflegevertrag_status" AS ENUM('draft', 'active', 'suspended', 'terminated');--> statement-breakpoint
CREATE TYPE "public"."plausibility_severity" AS ENUM('error', 'warning', 'info');--> statement-breakpoint
CREATE TYPE "public"."service_record_status" AS ENUM('draft', 'confirmed', 'billed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."session_end_reason" AS ENUM('geofence_exit', 'manual');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('active', 'stopped', 'released', 'synced');--> statement-breakpoint
CREATE TYPE "public"."availability_type" AS ENUM('available', 'unavailable', 'vacation', 'sick', 'training', 'requested_off');--> statement-breakpoint
CREATE TYPE "public"."shift_status" AS ENUM('draft', 'published', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."shift_type" AS ENUM('morning', 'afternoon', 'evening', 'night', 'on_call', 'custom');--> statement-breakpoint
CREATE TYPE "public"."employment_type" AS ENUM('vollzeit', 'teilzeit', 'minijob', 'freelance');--> statement-breakpoint
CREATE TYPE "public"."staff_status" AS ENUM('active', 'inactive', 'on_leave');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused');--> statement-breakpoint
CREATE TYPE "public"."ti_onboarding_status" AS ENUM('not_started', 'smcb_beantragt', 'smcb_erteilt', 'ti_aktiv', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."kim_nachricht_richtung" AS ENUM('outbound', 'inbound');--> statement-breakpoint
CREATE TYPE "public"."kim_nachricht_status" AS ENUM('pending', 'sent', 'delivered', 'read', 'failed');--> statement-breakpoint
CREATE TYPE "public"."smcb_antrag_anbieter" AS ENUM('d_trust', 'medisign');--> statement-breakpoint
CREATE TYPE "public"."smcb_antrag_status" AS ENUM('entwurf', 'eingereicht', 'in_bearbeitung', 'genehmigt', 'abgelehnt', 'storniert');--> statement-breakpoint
CREATE TYPE "public"."tour_status" AS ENUM('draft', 'scheduled', 'in_progress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('admin', 'coordinator', 'caregiver', 'billing', 'readonly');--> statement-breakpoint
CREATE TYPE "public"."vehicle_status" AS ENUM('active', 'inactive', 'in_maintenance');--> statement-breakpoint
CREATE TYPE "public"."vehicle_type" AS ENUM('pkw', 'transporter', 'fahrrad', 'e-bike', 'other');--> statement-breakpoint
CREATE TYPE "public"."visit_status" AS ENUM('scheduled', 'in_progress', 'completed', 'cancelled', 'missed');--> statement-breakpoint
CREATE TYPE "public"."voice_status" AS ENUM('PENDING', 'PROCESSING', 'DONE', 'FAILED');--> statement-breakpoint
CREATE TABLE "aerzte" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"tenant_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "annex_audit_log" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"contract_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"annex_type" "annex_type" NOT NULL,
	"action" "annex_action" NOT NULL,
	"device_id" text,
	"ip_address" varchar(45),
	"actor_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"entity_type" varchar(50) NOT NULL,
	"entity_id" text NOT NULL,
	"changed_by_user_id" text,
	"changed_by_agent_id" text,
	"action" varchar(20) NOT NULL,
	"old_values" jsonb,
	"new_values" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_accounts" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"provider_name" text NOT NULL,
	"external_account_id" text NOT NULL,
	"iban" text NOT NULL,
	"bic" text,
	"account_name" text NOT NULL,
	"last_sync_at" timestamp with time zone,
	"status" "bank_account_status" DEFAULT 'active' NOT NULL,
	"access_token_encrypted" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_transactions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"bank_account_id" text NOT NULL,
	"external_transaction_id" text NOT NULL,
	"value_date" date NOT NULL,
	"booking_date" date NOT NULL,
	"amount_cents" integer NOT NULL,
	"purpose" text,
	"counterparty_name" text,
	"counterparty_iban" text,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bank_transactions_bank_account_id_external_transaction_id_unique" UNIQUE("bank_account_id","external_transaction_id")
);
--> statement-breakpoint
CREATE TABLE "billing_claims" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"billing_period_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"kostentraeger_ik" text NOT NULL,
	"kostentraeger_name" text NOT NULL,
	"total_cents" integer NOT NULL,
	"status" "billing_claim_status" DEFAULT 'draft' NOT NULL,
	"dta_file_id" text,
	"submitted_at" timestamp with time zone,
	"response_at" timestamp with time zone,
	"rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "billing_periods" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"year" integer NOT NULL,
	"month" integer NOT NULL,
	"status" "billing_period_status" DEFAULT 'open' NOT NULL,
	"closed_at" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "billing_periods_tenant_id_year_month_unique" UNIQUE("tenant_id","year","month")
);
--> statement-breakpoint
CREATE TABLE "billing_positions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"claim_id" text NOT NULL,
	"service_record_id" text NOT NULL,
	"lk_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit_cents" integer NOT NULL,
	"total_cents" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "care_plan_items" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"care_plan_id" text NOT NULL,
	"leistungskomplex_id" text,
	"description" text NOT NULL,
	"frequency" jsonb,
	"responsible_qualification" text,
	"sort_order" integer NOT NULL,
	"notes" text,
	"wochentage" integer[] DEFAULT '{}',
	"zeitfenster_von" time,
	"zeitfenster_bis" time,
	"frequenz_art" text DEFAULT 'weekly',
	"frequenz_wert" integer DEFAULT 1,
	"sgb_type" text,
	"budget_art" text
);
--> statement-breakpoint
CREATE TABLE "care_plans" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"sis_id" text NOT NULL,
	"valid_from" date NOT NULL,
	"valid_to" date,
	"status" "care_plan_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_by" text NOT NULL,
	"lp_status" text DEFAULT 'draft' NOT NULL,
	"approved_by_user_id" text,
	"approved_at" timestamp with time zone,
	"freigabe_note" text,
	"linked_estimate_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "check_events" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"visit_id" text NOT NULL,
	"type" "check_event_type" NOT NULL,
	"client_timestamp" timestamp with time zone NOT NULL,
	"gps_lat" double precision,
	"gps_lng" double precision,
	"device_id" text,
	"synced_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contract_leistungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"contract_id" text NOT NULL,
	"leistungskomplex_id" text NOT NULL,
	"frequency" "frequency" NOT NULL,
	"units_per_week" integer,
	"price_cents" integer,
	"valid_from" date NOT NULL,
	"valid_until" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"kostentraeger_id" text NOT NULL,
	"contract_number" varchar(50) NOT NULL,
	"sgb_type" "sgb_type" NOT NULL,
	"bundesland" varchar(50) DEFAULT 'NRW' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"status" "contract_status" DEFAULT 'active' NOT NULL,
	"document_url" text,
	"annex_a_signed_at" timestamp with time zone,
	"annex_b_signed_at" timestamp with time zone,
	"annex_c_signed_at" timestamp with time zone,
	"annex_d_acknowledged_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "data_import_rows" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"session_id" text NOT NULL,
	"row_index" integer NOT NULL,
	"raw_data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"mapped_data" jsonb DEFAULT '{}'::jsonb,
	"status" "import_row_status" DEFAULT 'pending' NOT NULL,
	"error" text,
	"created_entity_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "data_import_sessions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"entity_type" "import_entity_type" NOT NULL,
	"status" "import_session_status" DEFAULT 'pending' NOT NULL,
	"file_name" text NOT NULL,
	"headers" text[] DEFAULT '{}',
	"column_mapping" jsonb DEFAULT '{}'::jsonb,
	"total_rows" integer DEFAULT 0 NOT NULL,
	"imported_rows" integer DEFAULT 0 NOT NULL,
	"error_rows" integer DEFAULT 0 NOT NULL,
	"skipped_rows" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "doc_entries" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"doc_type" "doc_type" NOT NULL,
	"template_id" text,
	"created_by" text NOT NULL,
	"signed_by" text,
	"signed_at" timestamp with time zone,
	"content" jsonb NOT NULL,
	"status" "doc_status" DEFAULT 'DRAFT' NOT NULL,
	"client_id" varchar(36),
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "doc_entries_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
CREATE TABLE "doc_templates" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text,
	"name" varchar(200) NOT NULL,
	"doc_type" "doc_type" NOT NULL,
	"schema" jsonb NOT NULL,
	"default_content" jsonb,
	"is_system" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_signatures" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"document_type" "signature_document_type" NOT NULL,
	"document_id" text NOT NULL,
	"signer_name" text NOT NULL,
	"signer_role" "signer_role" NOT NULL,
	"signer_user_id" text,
	"signature_data" text NOT NULL,
	"signed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" varchar(45),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dta_files" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"billing_period_id" text NOT NULL,
	"kostentraeger_ik" text NOT NULL,
	"format" text DEFAULT 'SGB5_302' NOT NULL,
	"content" "bytea",
	"checksum" text NOT NULL,
	"file_size_bytes" integer,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dunning_cases" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"stage" "dunning_stage" DEFAULT 'overdue' NOT NULL,
	"days_overdue" integer DEFAULT 0 NOT NULL,
	"total_open_cents" integer DEFAULT 0 NOT NULL,
	"last_escalated_at" timestamp with time zone,
	"next_action_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dunning_events" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"case_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"event_type" text NOT NULL,
	"from_stage" "dunning_stage",
	"to_stage" "dunning_stage",
	"triggered_by" text DEFAULT 'system',
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "elnw_submissions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"billing_period_id" text NOT NULL,
	"claim_id" text NOT NULL,
	"clearinghouse" text NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "elnw_submission_status" DEFAULT 'pending' NOT NULL,
	"reference_id" text,
	"xml_payload" text NOT NULL,
	"response_payload" text,
	"error_message" text
);
--> statement-breakpoint
CREATE TABLE "email_preferences" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"user_id" text NOT NULL,
	"unsubscribed_all" boolean DEFAULT false NOT NULL,
	"unsubscribed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_email_preferences_user" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "email_sequence_enrollments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"user_id" text NOT NULL,
	"sequence_id" varchar(100) NOT NULL,
	"status" "email_sequence_status" DEFAULT 'active' NOT NULL,
	"enrolled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"unsubscribed_at" timestamp with time zone,
	CONSTRAINT "uq_email_enrollment_user_sequence" UNIQUE("user_id","sequence_id")
);
--> statement-breakpoint
CREATE TABLE "email_sequence_logs" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"enrollment_id" text NOT NULL,
	"user_id" text NOT NULL,
	"sequence_id" varchar(100) NOT NULL,
	"email_id" varchar(100) NOT NULL,
	"sequence_day" integer NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone,
	"status" "email_send_status" DEFAULT 'scheduled' NOT NULL,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"is_test_send" boolean DEFAULT false NOT NULL,
	"tracking_token" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "employee_documents" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"document_type" "employee_document_type" NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" varchar(127) NOT NULL,
	"size_bytes" integer NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"uploaded_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"superseded_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "estimate_items" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"estimate_id" text NOT NULL,
	"leistungskomplex_id" text,
	"description" text NOT NULL,
	"unit" "unit_type" DEFAULT 'einsatz' NOT NULL,
	"price_cents" integer DEFAULT 0 NOT NULL,
	"frequency" "frequency" DEFAULT 'weekly' NOT NULL,
	"units_per_period" integer DEFAULT 1 NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estimates" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"created_by_user_id" text,
	"estimate_number" varchar(50) NOT NULL,
	"leistungsart" "leistungsart" NOT NULL,
	"valid_from" date NOT NULL,
	"valid_to" date NOT NULL,
	"status" "estimate_status" DEFAULT 'draft' NOT NULL,
	"total_cents" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "estimates_tenant_id_estimate_number_unique" UNIQUE("tenant_id","estimate_number")
);
--> statement-breakpoint
CREATE TABLE "evo_verordnungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text,
	"kim_nachricht_id" text,
	"verordnungstyp" "evo_verordnungstyp" NOT NULL,
	"status" "evo_status" DEFAULT 'eingegangen' NOT NULL,
	"fhir_bundle_id" varchar(100),
	"fhir_profile" varchar(255),
	"ausstelldatum" timestamp with time zone,
	"gueltig_bis" timestamp with time zone,
	"versicherten_nummer" varchar(30),
	"arzt_lanr" varchar(9),
	"arzt_name" varchar(255),
	"arzt_bsnr" varchar(9),
	"fhir_raw_json" jsonb,
	"notizen" text,
	"bearbeitet_von" text,
	"bearbeitet_am" timestamp with time zone,
	"abgerechnet_am" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expert_assessments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"standard_type" "expert_standard_type" NOT NULL,
	"assessment_date" date NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"score" numeric(5, 2),
	"risk_level" "risk_level",
	"created_by" text NOT NULL,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"client_id" varchar(36),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expert_assessments_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
CREATE TABLE "factoring_assignments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"provider_name" text NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"payment_term_days" integer NOT NULL,
	"fee_percent" numeric(5, 2) NOT NULL,
	"fee_cents" integer NOT NULL,
	"expected_payout_date" date NOT NULL,
	"actual_payout_date" date,
	"status" "factoring_status" DEFAULT 'assigned' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gkv_directory" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"name" varchar(255) NOT NULL,
	"short_name" varchar(100),
	"ik_nummer" varchar(9),
	"type" varchar(50),
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patient_arzt" (
	"patient_id" uuid NOT NULL,
	"arzt_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patient_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"phone" text,
	"email" text,
	"address" jsonb,
	"relationship_type" "relationship_type" NOT NULL,
	"is_legal_guardian" boolean DEFAULT false,
	"guardian_task_areas" jsonb,
	"has_health_care_proxy" boolean DEFAULT false,
	"has_property_proxy" boolean DEFAULT false,
	"has_general_power_of_attorney" boolean DEFAULT false,
	"is_emergency_contact" boolean DEFAULT false,
	"emergency_contact_priority" integer,
	"is_primary_contact" boolean DEFAULT false,
	"is_billing_recipient" boolean DEFAULT false,
	"has_apartment_key" boolean DEFAULT false,
	"can_receive_health_info" boolean DEFAULT false,
	"consent_given" boolean DEFAULT false,
	"consent_date" timestamp with time zone,
	"is_active" boolean DEFAULT true,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "privatleistungen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"patient_id" uuid NOT NULL,
	"leistung_id" uuid NOT NULL,
	"betrag" numeric(10, 2) NOT NULL,
	"datum" timestamp NOT NULL,
	"tenant_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_config" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"config" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"claim_id" text,
	"invoice_number" text NOT NULL,
	"invoice_date" date NOT NULL,
	"due_date_days" integer NOT NULL,
	"total_cents" integer NOT NULL,
	"paid_cents" integer DEFAULT 0 NOT NULL,
	"status" "invoice_status" DEFAULT 'open' NOT NULL,
	"factoring_assignment_id" text,
	"invoice_target" varchar(10) DEFAULT 'single' NOT NULL,
	"group_id" text,
	"billed_to_address" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_tenant_id_invoice_number_unique" UNIQUE("tenant_id","invoice_number")
);
--> statement-breakpoint
CREATE TABLE "kostentraeger" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"name" varchar(255) NOT NULL,
	"ik_nummer" varchar(9),
	"type" "kostentraeger_type" NOT NULL,
	"address" jsonb,
	"contact" jsonb,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leistungskomplex_preise" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"lk_id" text NOT NULL,
	"kostentraeger_ik" text NOT NULL,
	"preise_cents" integer NOT NULL,
	"effective_from" date NOT NULL,
	"effective_to" date
);
--> statement-breakpoint
CREATE TABLE "leistungskomplexe" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"bundesland" varchar(50) NOT NULL,
	"lk_number" varchar(10) NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"sgb_type_lk" "sgb_type_lk" NOT NULL,
	"base_price_cents" integer NOT NULL,
	"time_minutes" integer NOT NULL,
	"valid_from" date NOT NULL,
	"valid_until" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leistungskomplexe_bundesland_lk_number_valid_from_unique" UNIQUE("bundesland","lk_number","valid_from")
);
--> statement-breakpoint
CREATE TABLE "leistungsnachweis_items" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"leistungsnachweis_id" text NOT NULL,
	"pflegevertrag_leistung_id" text,
	"leistungskomplex_id" text,
	"description" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"performed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leistungsnachweise" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"pflegevertrag_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"visit_id" text,
	"staff_id" text NOT NULL,
	"service_date" date NOT NULL,
	"status" "leistungsnachweis_status" DEFAULT 'pending' NOT NULL,
	"billing_service_record_id" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leistungsplanung_positionen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"leistungsplanung_id" text NOT NULL,
	"leistungskomplex_id" text,
	"description" text NOT NULL,
	"unit" "unit_type" DEFAULT 'einsatz' NOT NULL,
	"frequency" "frequency" DEFAULT 'weekly' NOT NULL,
	"units_per_period" integer DEFAULT 1 NOT NULL,
	"price_cents" integer DEFAULT 0 NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leistungsplanungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"created_by_user_id" text,
	"freigegeben_by_user_id" text,
	"parent_planung_id" text,
	"version" integer DEFAULT 1 NOT NULL,
	"status" "leistungsplanung_status" DEFAULT 'entwurf' NOT NULL,
	"valid_from" date NOT NULL,
	"valid_to" date,
	"notes" text,
	"freigegeben_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patient_documents" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"document_type" "patient_document_type" NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" varchar(127) NOT NULL,
	"size_bytes" integer NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"uploaded_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"superseded_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"date_of_birth" date NOT NULL,
	"gender" varchar(10),
	"pflege_grad" "pflege_grad" NOT NULL,
	"pflege_grad_since" date,
	"kostentraeger_id" text NOT NULL,
	"versicherten_nummer" varchar(30),
	"street" varchar(255) NOT NULL,
	"house_number" varchar(20) NOT NULL,
	"postal_code" varchar(10) NOT NULL,
	"city" varchar(100) NOT NULL,
	"phone" varchar(20),
	"email" varchar(255),
	"emergency_contact" jsonb,
	"status" "patient_status" DEFAULT 'active' NOT NULL,
	"deleted_at" timestamp with time zone,
	"consent_given_at" timestamp with time zone,
	"consent_document_url" text,
	"notes" text,
	"lat_microdeg" integer,
	"lng_microdeg" integer,
	"behandlungspflege_budget_cents" integer,
	"versorgungsbeginn" date,
	"versorgungsende" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_matches" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"payment_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"matched_cents" integer NOT NULL,
	"match_type" "match_type" NOT NULL,
	"confidence" real,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_user_id" text
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"source" "payment_source" NOT NULL,
	"bank_transaction_id" text,
	"amount_cents" integer NOT NULL,
	"payment_date" date NOT NULL,
	"sender_name" text,
	"sender_iban" text,
	"purpose" text,
	"match_status" "payment_match_status" DEFAULT 'unmatched' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pflegebudget_config" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"pflegegrad" integer NOT NULL,
	"budget_art" text NOT NULL,
	"betrag_cents" integer NOT NULL,
	"gueltig_ab" date NOT NULL,
	"gueltig_bis" date
);
--> statement-breakpoint
CREATE TABLE "pflegedienst_punktwerte" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"bundesland" text NOT NULL,
	"sgb_typ" "sgb_type_lk" NOT NULL,
	"punktwert_cent_x10000" integer NOT NULL,
	"gueltig_ab" date NOT NULL,
	"gueltig_bis" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pflegedienst_punktwerte_tenant_id_bundesland_sgb_typ_gueltig_ab_unique" UNIQUE("tenant_id","bundesland","sgb_typ","gueltig_ab")
);
--> statement-breakpoint
CREATE TABLE "pflegevertraege" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"estimate_id" text,
	"contract_number" varchar(50) NOT NULL,
	"leistungsart" "leistungsart" NOT NULL,
	"status" "pflegevertrag_status" DEFAULT 'draft' NOT NULL,
	"valid_from" date NOT NULL,
	"valid_to" date,
	"care_goals" text,
	"special_requirements" text,
	"payment_terms" text,
	"signed_by_patient_at" timestamp with time zone,
	"signed_by_staff_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pflegevertraege_tenant_id_contract_number_unique" UNIQUE("tenant_id","contract_number")
);
--> statement-breakpoint
CREATE TABLE "pflegevertrag_leistungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"pflegevertrag_id" text NOT NULL,
	"estimate_item_id" text,
	"leistungskomplex_id" text,
	"description" text NOT NULL,
	"unit" "unit_type" DEFAULT 'einsatz' NOT NULL,
	"frequency" "frequency" DEFAULT 'weekly' NOT NULL,
	"units_per_period" integer DEFAULT 1 NOT NULL,
	"price_cents" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plausibility_results" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"claim_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"severity" "plausibility_severity" NOT NULL,
	"message" text NOT NULL,
	"affected_positions" jsonb,
	"resolved_at" timestamp with time zone,
	"resolved_by_user_id" text,
	"override_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "private_appointments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"appointment_date" varchar(10) NOT NULL,
	"start_time" varchar(5),
	"end_time" varchar(5),
	"all_day" boolean DEFAULT false NOT NULL,
	"title" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "refresh_tokens" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refresh_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "rule_engine_configs" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"bundesland" text NOT NULL,
	"version" text NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"rules" jsonb NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rule_engine_configs_bundesland_version_unique" UNIQUE("bundesland","version")
);
--> statement-breakpoint
CREATE TABLE "service_records" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"visit_id" text,
	"lk_id" text NOT NULL,
	"performed_at" timestamp with time zone NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"status" "service_record_status" DEFAULT 'draft' NOT NULL,
	"confirmed_by_staff_id" text,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_transcription_chunks" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"session_id" text NOT NULL,
	"extracted_vital_signs" jsonb,
	"extracted_leistungen" jsonb,
	"extracted_zusatzleistungen" jsonb,
	"raw_text" text,
	"chunk_index" text DEFAULT '0' NOT NULL,
	"client_timestamp" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"tour_id" text,
	"doc_entry_id" text,
	"status" "session_status" DEFAULT 'active' NOT NULL,
	"geofence_trigger" boolean DEFAULT false NOT NULL,
	"start_lat" double precision,
	"start_lng" double precision,
	"end_reason" "session_end_reason",
	"stopped_at" timestamp with time zone,
	"released_at" timestamp with time zone,
	"release_data" jsonb,
	"session_local_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_session_local_id_unique" UNIQUE("session_local_id")
);
--> statement-breakpoint
CREATE TABLE "availability" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"availability_date" date NOT NULL,
	"availability_type" "availability_type" NOT NULL,
	"start_time" time,
	"end_time" time,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "qualification_constraints" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"shift_type" "shift_type" NOT NULL,
	"required_qualification" varchar(100) NOT NULL,
	"min_count" integer DEFAULT 1 NOT NULL,
	"max_count" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shift_templates" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"name" varchar(100) NOT NULL,
	"shift_type" "shift_type" NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"required_qualifications" text[] DEFAULT '{}',
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shifts" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"template_id" text,
	"shift_date" date NOT NULL,
	"shift_type" "shift_type" NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"status" "shift_status" DEFAULT 'draft' NOT NULL,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sis_assessments" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"assessment_date" date NOT NULL,
	"thematic_field_1" jsonb,
	"thematic_field_2" jsonb,
	"thematic_field_3" jsonb,
	"thematic_field_4" jsonb,
	"thematic_field_5" jsonb,
	"thematic_field_6" jsonb,
	"individual_risk" jsonb,
	"main_problem" text,
	"created_by" text NOT NULL,
	"validated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"user_id" text,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"date_of_birth" date,
	"gender" varchar(10),
	"phone" varchar(20),
	"email" varchar(255),
	"street" varchar(255),
	"house_number" varchar(20),
	"postal_code" varchar(10),
	"city" varchar(100),
	"qualifications" text[] DEFAULT '{}',
	"employment_type" "employment_type" DEFAULT 'teilzeit' NOT NULL,
	"weekly_hours" numeric(4, 1),
	"start_date" date,
	"end_date" date,
	"availability" jsonb,
	"status" "staff_status" DEFAULT 'active' NOT NULL,
	"self_service_pin_hash" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_qualifications" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"qualification_name" text NOT NULL,
	"issued_at" date,
	"expires_at" date,
	"certificate_storage_key" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stripe_webhook_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"processed" boolean DEFAULT false NOT NULL,
	"processed_at" timestamp with time zone,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "employee_sub_tenants" (
	"employee_id" uuid NOT NULL,
	"sub_tenant_id" uuid NOT NULL,
	CONSTRAINT "employee_sub_tenants_employee_id_sub_tenant_id_pk" PRIMARY KEY("employee_id","sub_tenant_id")
);
--> statement-breakpoint
CREATE TABLE "sub_tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"address" jsonb,
	"contact_person" varchar(255),
	"phone_number" varchar(20),
	"email" varchar(255),
	"is_active" boolean DEFAULT true NOT NULL,
	"is_draft" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_groups" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"name" varchar(255) NOT NULL,
	"holding_name" varchar(255),
	"holding_address" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"bundesland" varchar(50) NOT NULL,
	"ik_nummer" varchar(20),
	"tenant_number" serial NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"stripe_customer_id" text,
	"stripe_subscription_id" text,
	"subscription_status" "subscription_status",
	"trial_ends_at" timestamp with time zone,
	"current_period_end" timestamp with time zone,
	"grace_period_end" timestamp with time zone,
	"group_id" text,
	"billing_invoice_target" varchar(10) DEFAULT 'self' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenants_slug_unique" UNIQUE("slug"),
	CONSTRAINT "tenants_tenant_number_unique" UNIQUE("tenant_number"),
	CONSTRAINT "tenants_stripe_customer_id_unique" UNIQUE("stripe_customer_id"),
	CONSTRAINT "tenants_stripe_subscription_id_unique" UNIQUE("stripe_subscription_id")
);
--> statement-breakpoint
CREATE TABLE "ti_einrichtungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"onboarding_status" "ti_onboarding_status" DEFAULT 'not_started' NOT NULL,
	"smcb_inhaber" varchar(255),
	"smcb_ik_nummer" varchar(9),
	"smcb_aussteller_anbieter" varchar(50),
	"smcb_ausgestellt_am" timestamp with time zone,
	"smcb_gueltig_bis" timestamp with time zone,
	"kim_adresse" varchar(255),
	"kim_adresse_aktiviert_am" timestamp with time zone,
	"gateway_partner" varchar(100),
	"gateway_konfiguriert" boolean DEFAULT false NOT NULL,
	"gateway_konfiguriert_am" timestamp with time zone,
	"vzd_registriert" boolean DEFAULT false NOT NULL,
	"vzd_registriert_am" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ti_einrichtungen_tenant_id_unique" UNIQUE("tenant_id")
);
--> statement-breakpoint
CREATE TABLE "ti_kim_nachrichten" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"richtung" "kim_nachricht_richtung" NOT NULL,
	"status" "kim_nachricht_status" DEFAULT 'pending' NOT NULL,
	"absender_kim" varchar(255) NOT NULL,
	"empfaenger_kim" varchar(255) NOT NULL,
	"betreff" varchar(500) NOT NULL,
	"nachricht_body" text NOT NULL,
	"anhaenge" jsonb,
	"gateway_message_id" varchar(255),
	"gateway_fehler_code" varchar(50),
	"gateway_fehler_text" text,
	"sende_versuche_anzahl" integer DEFAULT 0 NOT NULL,
	"gesendet_am" timestamp with time zone,
	"empfangen_am" timestamp with time zone,
	"gelesen_am" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ti_smcb_antraege" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"anbieter" "smcb_antrag_anbieter" NOT NULL,
	"status" "smcb_antrag_status" DEFAULT 'entwurf' NOT NULL,
	"einrichtungsname" varchar(255) NOT NULL,
	"ik_nummer" varchar(9) NOT NULL,
	"ansprechpartner_name" varchar(200),
	"ansprechpartner_email" varchar(255),
	"ansprechpartner_telefon" varchar(30),
	"referenz_nummer" varchar(100),
	"eingereicht_am" timestamp with time zone,
	"bescheid_am" timestamp with time zone,
	"ablehnungsgrund" text,
	"notizen" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tour_auto_assign_drafts" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"date" date NOT NULL,
	"assignments" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"unassignable_visit_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"expected_deckungsbeitrag_delta" numeric(10, 2),
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tour_versions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"tour_id" text NOT NULL,
	"version_number" integer NOT NULL,
	"comment" text,
	"visits_snapshot" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_released" boolean DEFAULT false NOT NULL,
	"released_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tours" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"date" date NOT NULL,
	"staff_id" text NOT NULL,
	"status" "tour_status" DEFAULT 'draft' NOT NULL,
	"notes" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tracking_events" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text,
	"user_id" text,
	"session_id" varchar(128),
	"event_type" varchar(100) NOT NULL,
	"properties" jsonb DEFAULT '{}'::jsonb,
	"schema_version" varchar(10) DEFAULT '1' NOT NULL,
	"source" varchar(20) DEFAULT 'api' NOT NULL,
	"ip_hash" varchar(64),
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_group_memberships" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"user_id" text NOT NULL,
	"group_id" text NOT NULL,
	"roles" text[] DEFAULT '{"group_viewer"}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_group_memberships_user_id_group_id_unique" UNIQUE("user_id","group_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"email" varchar(255),
	"employee_number" integer,
	"password_hash" text NOT NULL,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"role" "user_role" DEFAULT 'caregiver' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"consent_given_at" timestamp with time zone,
	"screenshot_opt_in" boolean DEFAULT false NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"name" text NOT NULL,
	"license_plate" text,
	"type" "vehicle_type" NOT NULL,
	"capacity_persons" integer DEFAULT 1 NOT NULL,
	"notes" text,
	"status" "vehicle_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verordnungen" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"qr_raw" text,
	"verordnung_art" text NOT NULL,
	"ausstellungs_datum" date NOT NULL,
	"gueltig_von" date,
	"gueltig_bis" date,
	"arzt_name" text,
	"arzt_lanr" text,
	"arzt_bsnr" text,
	"diagnose_icd" text[] DEFAULT '{}',
	"leistungen" jsonb DEFAULT '[]'::jsonb,
	"status" text DEFAULT 'active' NOT NULL,
	"care_plan_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"tour_id" text,
	"patient_id" text NOT NULL,
	"staff_id" text NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"actual_checkin_at" timestamp with time zone,
	"actual_checkout_at" timestamp with time zone,
	"status" "visit_status" DEFAULT 'scheduled' NOT NULL,
	"location_lat" integer,
	"location_lon" integer,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vital_sign_thresholds" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"metric" text NOT NULL,
	"min_value" numeric(7, 2),
	"max_value" numeric(7, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vital_sign_thresholds_patient_id_metric_unique" UNIQUE("patient_id","metric")
);
--> statement-breakpoint
CREATE TABLE "vital_signs" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"recorded_by" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"systolic_bp" integer,
	"diastolic_bp" integer,
	"pulse" integer,
	"temperature" numeric(4, 1),
	"blood_glucose" numeric(5, 1),
	"o2_saturation" integer,
	"weight" numeric(5, 2),
	"pain_nrs" integer,
	"notes" text,
	"client_id" varchar(36),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vital_signs_client_id_unique" UNIQUE("client_id"),
	CONSTRAINT "pain_nrs_check" CHECK ("vital_signs"."pain_nrs" >= 0 AND "vital_signs"."pain_nrs" <= 10)
);
--> statement-breakpoint
CREATE TABLE "voice_transcriptions" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"doc_entry_id" text,
	"audio_storage_key" text NOT NULL,
	"raw_transcript" text,
	"caregiver_transcript" text,
	"speaker_segments" jsonb,
	"caregiver_speaker" text,
	"structured_output" jsonb,
	"fall_detected" boolean DEFAULT false NOT NULL,
	"audio_processing_metadata" jsonb,
	"status" "voice_status" DEFAULT 'PENDING' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wound_documentation" (
	"id" text PRIMARY KEY DEFAULT 'gen_random_uuid()' NOT NULL,
	"tenant_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"wound_location" text NOT NULL,
	"wound_type" text NOT NULL,
	"assessment_date" date NOT NULL,
	"length_mm" integer,
	"width_mm" integer,
	"depth_mm" integer,
	"wound_stage" text,
	"exudate_type" text,
	"exudate_amount" text,
	"surrounding_tissue" text,
	"treatment_used" text,
	"dressing_type" text,
	"photo_storage_key" text,
	"notes" text,
	"created_by" text NOT NULL,
	"reviewed_by" text,
	"client_id" varchar(36),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wound_documentation_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
ALTER TABLE "annex_audit_log" ADD CONSTRAINT "annex_audit_log_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "annex_audit_log" ADD CONSTRAINT "annex_audit_log_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "annex_audit_log" ADD CONSTRAINT "annex_audit_log_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "annex_audit_log" ADD CONSTRAINT "annex_audit_log_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_changed_by_user_id_users_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_transactions" ADD CONSTRAINT "bank_transactions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_transactions" ADD CONSTRAINT "bank_transactions_bank_account_id_bank_accounts_id_fk" FOREIGN KEY ("bank_account_id") REFERENCES "public"."bank_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD CONSTRAINT "billing_claims_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD CONSTRAINT "billing_claims_billing_period_id_billing_periods_id_fk" FOREIGN KEY ("billing_period_id") REFERENCES "public"."billing_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD CONSTRAINT "billing_claims_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_claims" ADD CONSTRAINT "billing_claims_dta_file_id_dta_files_id_fk" FOREIGN KEY ("dta_file_id") REFERENCES "public"."dta_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_periods" ADD CONSTRAINT "billing_periods_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_positions" ADD CONSTRAINT "billing_positions_claim_id_billing_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."billing_claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_positions" ADD CONSTRAINT "billing_positions_service_record_id_service_records_id_fk" FOREIGN KEY ("service_record_id") REFERENCES "public"."service_records"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_positions" ADD CONSTRAINT "billing_positions_lk_id_leistungskomplexe_id_fk" FOREIGN KEY ("lk_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plan_items" ADD CONSTRAINT "care_plan_items_care_plan_id_care_plans_id_fk" FOREIGN KEY ("care_plan_id") REFERENCES "public"."care_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plan_items" ADD CONSTRAINT "care_plan_items_leistungskomplex_id_leistungskomplexe_id_fk" FOREIGN KEY ("leistungskomplex_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plans" ADD CONSTRAINT "care_plans_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plans" ADD CONSTRAINT "care_plans_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plans" ADD CONSTRAINT "care_plans_sis_id_sis_assessments_id_fk" FOREIGN KEY ("sis_id") REFERENCES "public"."sis_assessments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plans" ADD CONSTRAINT "care_plans_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plans" ADD CONSTRAINT "care_plans_approved_by_user_id_users_id_fk" FOREIGN KEY ("approved_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_plans" ADD CONSTRAINT "care_plans_linked_estimate_id_estimates_id_fk" FOREIGN KEY ("linked_estimate_id") REFERENCES "public"."estimates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_events" ADD CONSTRAINT "check_events_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_events" ADD CONSTRAINT "check_events_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_leistungen" ADD CONSTRAINT "contract_leistungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_leistungen" ADD CONSTRAINT "contract_leistungen_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contract_leistungen" ADD CONSTRAINT "contract_leistungen_leistungskomplex_id_leistungskomplexe_id_fk" FOREIGN KEY ("leistungskomplex_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_kostentraeger_id_kostentraeger_id_fk" FOREIGN KEY ("kostentraeger_id") REFERENCES "public"."kostentraeger"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "data_import_rows" ADD CONSTRAINT "data_import_rows_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "data_import_rows" ADD CONSTRAINT "data_import_rows_session_id_data_import_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."data_import_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "data_import_sessions" ADD CONSTRAINT "data_import_sessions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doc_entries" ADD CONSTRAINT "doc_entries_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doc_entries" ADD CONSTRAINT "doc_entries_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doc_entries" ADD CONSTRAINT "doc_entries_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doc_entries" ADD CONSTRAINT "doc_entries_signed_by_staff_id_fk" FOREIGN KEY ("signed_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doc_templates" ADD CONSTRAINT "doc_templates_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_signatures" ADD CONSTRAINT "document_signatures_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_signatures" ADD CONSTRAINT "document_signatures_signer_user_id_users_id_fk" FOREIGN KEY ("signer_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dta_files" ADD CONSTRAINT "dta_files_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dta_files" ADD CONSTRAINT "dta_files_billing_period_id_billing_periods_id_fk" FOREIGN KEY ("billing_period_id") REFERENCES "public"."billing_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dunning_cases" ADD CONSTRAINT "dunning_cases_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dunning_cases" ADD CONSTRAINT "dunning_cases_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dunning_events" ADD CONSTRAINT "dunning_events_case_id_dunning_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."dunning_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "elnw_submissions" ADD CONSTRAINT "elnw_submissions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "elnw_submissions" ADD CONSTRAINT "elnw_submissions_billing_period_id_billing_periods_id_fk" FOREIGN KEY ("billing_period_id") REFERENCES "public"."billing_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "elnw_submissions" ADD CONSTRAINT "elnw_submissions_claim_id_billing_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."billing_claims"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_preferences" ADD CONSTRAINT "email_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_sequence_enrollments" ADD CONSTRAINT "email_sequence_enrollments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_sequence_logs" ADD CONSTRAINT "email_sequence_logs_enrollment_id_email_sequence_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "public"."email_sequence_enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_documents" ADD CONSTRAINT "employee_documents_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_documents" ADD CONSTRAINT "employee_documents_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "employee_documents" ADD CONSTRAINT "employee_documents_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estimate_items" ADD CONSTRAINT "estimate_items_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estimate_items" ADD CONSTRAINT "estimate_items_estimate_id_estimates_id_fk" FOREIGN KEY ("estimate_id") REFERENCES "public"."estimates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estimate_items" ADD CONSTRAINT "estimate_items_leistungskomplex_id_leistungskomplexe_id_fk" FOREIGN KEY ("leistungskomplex_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estimates" ADD CONSTRAINT "estimates_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estimates" ADD CONSTRAINT "estimates_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estimates" ADD CONSTRAINT "estimates_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evo_verordnungen" ADD CONSTRAINT "evo_verordnungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evo_verordnungen" ADD CONSTRAINT "evo_verordnungen_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evo_verordnungen" ADD CONSTRAINT "evo_verordnungen_kim_nachricht_id_ti_kim_nachrichten_id_fk" FOREIGN KEY ("kim_nachricht_id") REFERENCES "public"."ti_kim_nachrichten"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expert_assessments" ADD CONSTRAINT "expert_assessments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expert_assessments" ADD CONSTRAINT "expert_assessments_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expert_assessments" ADD CONSTRAINT "expert_assessments_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expert_assessments" ADD CONSTRAINT "expert_assessments_reviewed_by_staff_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "factoring_assignments" ADD CONSTRAINT "factoring_assignments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "factoring_assignments" ADD CONSTRAINT "factoring_assignments_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_contacts" ADD CONSTRAINT "patient_contacts_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_contacts" ADD CONSTRAINT "patient_contacts_organization_id_tenants_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_claim_id_billing_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."billing_claims"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_group_id_tenant_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."tenant_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kostentraeger" ADD CONSTRAINT "kostentraeger_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungskomplex_preise" ADD CONSTRAINT "leistungskomplex_preise_lk_id_leistungskomplexe_id_fk" FOREIGN KEY ("lk_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweis_items" ADD CONSTRAINT "leistungsnachweis_items_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweis_items" ADD CONSTRAINT "leistungsnachweis_items_leistungsnachweis_id_leistungsnachweise_id_fk" FOREIGN KEY ("leistungsnachweis_id") REFERENCES "public"."leistungsnachweise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweis_items" ADD CONSTRAINT "leistungsnachweis_items_pflegevertrag_leistung_id_pflegevertrag_leistungen_id_fk" FOREIGN KEY ("pflegevertrag_leistung_id") REFERENCES "public"."pflegevertrag_leistungen"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweis_items" ADD CONSTRAINT "leistungsnachweis_items_leistungskomplex_id_leistungskomplexe_id_fk" FOREIGN KEY ("leistungskomplex_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweise" ADD CONSTRAINT "leistungsnachweise_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweise" ADD CONSTRAINT "leistungsnachweise_pflegevertrag_id_pflegevertraege_id_fk" FOREIGN KEY ("pflegevertrag_id") REFERENCES "public"."pflegevertraege"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweise" ADD CONSTRAINT "leistungsnachweise_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsnachweise" ADD CONSTRAINT "leistungsnachweise_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanung_positionen" ADD CONSTRAINT "leistungsplanung_positionen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanung_positionen" ADD CONSTRAINT "leistungsplanung_positionen_leistungsplanung_id_leistungsplanungen_id_fk" FOREIGN KEY ("leistungsplanung_id") REFERENCES "public"."leistungsplanungen"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanung_positionen" ADD CONSTRAINT "leistungsplanung_positionen_leistungskomplex_id_leistungskomplexe_id_fk" FOREIGN KEY ("leistungskomplex_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanungen" ADD CONSTRAINT "leistungsplanungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanungen" ADD CONSTRAINT "leistungsplanungen_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanungen" ADD CONSTRAINT "leistungsplanungen_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanungen" ADD CONSTRAINT "leistungsplanungen_freigegeben_by_user_id_users_id_fk" FOREIGN KEY ("freigegeben_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leistungsplanungen" ADD CONSTRAINT "leistungsplanungen_parent_planung_id_leistungsplanungen_id_fk" FOREIGN KEY ("parent_planung_id") REFERENCES "public"."leistungsplanungen"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_documents" ADD CONSTRAINT "patient_documents_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_documents" ADD CONSTRAINT "patient_documents_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patient_documents" ADD CONSTRAINT "patient_documents_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_kostentraeger_id_kostentraeger_id_fk" FOREIGN KEY ("kostentraeger_id") REFERENCES "public"."kostentraeger"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_matches" ADD CONSTRAINT "payment_matches_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_matches" ADD CONSTRAINT "payment_matches_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_matches" ADD CONSTRAINT "payment_matches_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_bank_transaction_id_bank_transactions_id_fk" FOREIGN KEY ("bank_transaction_id") REFERENCES "public"."bank_transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegedienst_punktwerte" ADD CONSTRAINT "pflegedienst_punktwerte_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegevertraege" ADD CONSTRAINT "pflegevertraege_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegevertraege" ADD CONSTRAINT "pflegevertraege_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegevertraege" ADD CONSTRAINT "pflegevertraege_estimate_id_estimates_id_fk" FOREIGN KEY ("estimate_id") REFERENCES "public"."estimates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegevertrag_leistungen" ADD CONSTRAINT "pflegevertrag_leistungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegevertrag_leistungen" ADD CONSTRAINT "pflegevertrag_leistungen_pflegevertrag_id_pflegevertraege_id_fk" FOREIGN KEY ("pflegevertrag_id") REFERENCES "public"."pflegevertraege"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegevertrag_leistungen" ADD CONSTRAINT "pflegevertrag_leistungen_estimate_item_id_estimate_items_id_fk" FOREIGN KEY ("estimate_item_id") REFERENCES "public"."estimate_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pflegevertrag_leistungen" ADD CONSTRAINT "pflegevertrag_leistungen_leistungskomplex_id_leistungskomplexe_id_fk" FOREIGN KEY ("leistungskomplex_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plausibility_results" ADD CONSTRAINT "plausibility_results_claim_id_billing_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."billing_claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_appointments" ADD CONSTRAINT "private_appointments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_appointments" ADD CONSTRAINT "private_appointments_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_lk_id_leistungskomplexe_id_fk" FOREIGN KEY ("lk_id") REFERENCES "public"."leistungskomplexe"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_confirmed_by_staff_id_staff_id_fk" FOREIGN KEY ("confirmed_by_staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_transcription_chunks" ADD CONSTRAINT "session_transcription_chunks_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_transcription_chunks" ADD CONSTRAINT "session_transcription_chunks_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_tour_id_tours_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tours"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_doc_entry_id_doc_entries_id_fk" FOREIGN KEY ("doc_entry_id") REFERENCES "public"."doc_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability" ADD CONSTRAINT "availability_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability" ADD CONSTRAINT "availability_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "qualification_constraints" ADD CONSTRAINT "qualification_constraints_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_templates" ADD CONSTRAINT "shift_templates_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sis_assessments" ADD CONSTRAINT "sis_assessments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sis_assessments" ADD CONSTRAINT "sis_assessments_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sis_assessments" ADD CONSTRAINT "sis_assessments_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sis_assessments" ADD CONSTRAINT "sis_assessments_validated_by_staff_id_fk" FOREIGN KEY ("validated_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff" ADD CONSTRAINT "staff_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff" ADD CONSTRAINT "staff_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_qualifications" ADD CONSTRAINT "staff_qualifications_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_qualifications" ADD CONSTRAINT "staff_qualifications_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_tenants" ADD CONSTRAINT "sub_tenants_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_group_id_tenant_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."tenant_groups"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ti_einrichtungen" ADD CONSTRAINT "ti_einrichtungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ti_kim_nachrichten" ADD CONSTRAINT "ti_kim_nachrichten_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ti_smcb_antraege" ADD CONSTRAINT "ti_smcb_antraege_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tour_auto_assign_drafts" ADD CONSTRAINT "tour_auto_assign_drafts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tour_versions" ADD CONSTRAINT "tour_versions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tour_versions" ADD CONSTRAINT "tour_versions_tour_id_tours_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tours"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tours" ADD CONSTRAINT "tours_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tours" ADD CONSTRAINT "tours_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_group_memberships" ADD CONSTRAINT "user_group_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_group_memberships" ADD CONSTRAINT "user_group_memberships_group_id_tenant_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."tenant_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verordnungen" ADD CONSTRAINT "verordnungen_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verordnungen" ADD CONSTRAINT "verordnungen_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verordnungen" ADD CONSTRAINT "verordnungen_care_plan_id_care_plans_id_fk" FOREIGN KEY ("care_plan_id") REFERENCES "public"."care_plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_tour_id_tours_id_fk" FOREIGN KEY ("tour_id") REFERENCES "public"."tours"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vital_sign_thresholds" ADD CONSTRAINT "vital_sign_thresholds_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vital_sign_thresholds" ADD CONSTRAINT "vital_sign_thresholds_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vital_signs" ADD CONSTRAINT "vital_signs_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vital_signs" ADD CONSTRAINT "vital_signs_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vital_signs" ADD CONSTRAINT "vital_signs_recorded_by_staff_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voice_transcriptions" ADD CONSTRAINT "voice_transcriptions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voice_transcriptions" ADD CONSTRAINT "voice_transcriptions_doc_entry_id_doc_entries_id_fk" FOREIGN KEY ("doc_entry_id") REFERENCES "public"."doc_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "voice_transcriptions" ADD CONSTRAINT "voice_transcriptions_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wound_documentation" ADD CONSTRAINT "wound_documentation_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wound_documentation" ADD CONSTRAINT "wound_documentation_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wound_documentation" ADD CONSTRAINT "wound_documentation_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wound_documentation" ADD CONSTRAINT "wound_documentation_reviewed_by_staff_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dunning_cases_tenant_idx" ON "dunning_cases" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "dunning_cases_invoice_idx" ON "dunning_cases" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "dunning_cases_stage_idx" ON "dunning_cases" USING btree ("tenant_id","stage");--> statement-breakpoint
CREATE INDEX "dunning_events_case_idx" ON "dunning_events" USING btree ("case_id");--> statement-breakpoint
CREATE INDEX "email_preferences_user_idx" ON "email_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "email_enrollment_user_idx" ON "email_sequence_enrollments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "email_enrollment_sequence_idx" ON "email_sequence_enrollments" USING btree ("sequence_id");--> statement-breakpoint
CREATE INDEX "email_enrollment_status_idx" ON "email_sequence_enrollments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "email_log_enrollment_idx" ON "email_sequence_logs" USING btree ("enrollment_id");--> statement-breakpoint
CREATE INDEX "email_log_user_idx" ON "email_sequence_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "email_log_scheduled_at_idx" ON "email_sequence_logs" USING btree ("scheduled_at");--> statement-breakpoint
CREATE INDEX "email_log_status_idx" ON "email_sequence_logs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "email_log_tracking_token_idx" ON "email_sequence_logs" USING btree ("tracking_token");--> statement-breakpoint
CREATE INDEX "stripe_webhook_events_type_idx" ON "stripe_webhook_events" USING btree ("type");--> statement-breakpoint
CREATE INDEX "tour_auto_assign_drafts_tenant_idx" ON "tour_auto_assign_drafts" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "tour_versions_tour_idx" ON "tour_versions" USING btree ("tour_id");--> statement-breakpoint
CREATE INDEX "tour_versions_tenant_idx" ON "tour_versions" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "tracking_events_tenant_idx" ON "tracking_events" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "tracking_events_event_type_idx" ON "tracking_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "tracking_events_occurred_at_idx" ON "tracking_events" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "tracking_events_user_idx" ON "tracking_events" USING btree ("user_id");