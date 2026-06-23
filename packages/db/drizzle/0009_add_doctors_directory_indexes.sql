-- Indexes for doctors_directory search optimization
CREATE INDEX "doctors_directory_postal_code_idx" ON "public"."doctors_directory" USING btree ("postal_code");
CREATE INDEX "doctors_directory_bundesland_idx" ON "public"."doctors_directory" USING btree ("bundesland");
CREATE INDEX "doctors_directory_name_idx" ON "public"."doctors_directory" USING btree ("nachname", "vorname");
