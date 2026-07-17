-- Migration: 0070_doctors_directory
-- Issue: GRAAAAAA-2074
-- Description: Add doctors_directory table for KBV Arztsuche cache

-- Create doctors_directory table
CREATE TABLE IF NOT EXISTS "doctors_directory" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lanr" varchar(9) UNIQUE,
	"bsnr" varchar(9),
	"vorname" varchar(100),
	"nachname" varchar(100) NOT NULL,
	"fachgebiet" varchar(100),
	"praxis_name" varchar(255),
	"street" varchar(255),
	"postal_code" varchar(10),
	"city" varchar(100),
	"phone" varchar(30),
	"bundesland" varchar(50),
	"active" boolean NOT NULL DEFAULT true,
	"created_at" timestamp with time zone NOT NULL DEFAULT now(),
	"updated_at" timestamp with time zone NOT NULL DEFAULT now()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_doctors_directory_name" ON "doctors_directory" ("nachname");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_doctors_directory_lanr" ON "doctors_directory" ("lanr");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_doctors_directory_plz" ON "doctors_directory" ("postal_code");
