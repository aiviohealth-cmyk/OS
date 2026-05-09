
CREATE TYPE "public"."sub_tenant_status" AS ENUM('draft', 'active', 'inactive');--> statement-breakpoint
CREATE TYPE "public"."sub_tenant_type" AS ENUM('standort', 'wohngruppe', 'region');
CREATE TABLE "employee_sub_tenants" (
	"employee_id" uuid NOT NULL,
	"sub_tenant_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sub_tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"type" "sub_tenant_type" NOT NULL,
	"status" "sub_tenant_status" DEFAULT 'draft' NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tours" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"sub_tenant_id" uuid,
	"title" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
