CREATE SCHEMA "public";
CREATE SCHEMA "asrs";
CREATE SCHEMA "asrs_erd";
CREATE SCHEMA "neon_auth";
CREATE ROLE "cloud_admin" WITH SUPERUSER CREATEDB CREATEROLE LOGIN REPLICATION BYPASSRLS;
CREATE ROLE "neon_auth" WITH NOINHERIT LOGIN;
CREATE ROLE "neon_service" WITH CREATEDB CREATEROLE LOGIN REPLICATION BYPASSRLS;
CREATE ROLE "neon_superuser" WITH CREATEDB CREATEROLE REPLICATION BYPASSRLS;
CREATE ROLE "neondb_owner" WITH CREATEDB CREATEROLE LOGIN REPLICATION BYPASSRLS;
CREATE ROLE "pg_checkpoint";
CREATE ROLE "pg_create_subscription";
CREATE ROLE "pg_database_owner";
CREATE ROLE "pg_execute_server_program";
CREATE ROLE "pg_maintain";
CREATE ROLE "pg_monitor";
CREATE ROLE "pg_read_all_data";
CREATE ROLE "pg_read_all_settings";
CREATE ROLE "pg_read_all_stats";
CREATE ROLE "pg_read_server_files";
CREATE ROLE "pg_signal_autovacuum_worker";
CREATE ROLE "pg_signal_backend";
CREATE ROLE "pg_stat_scan_tables";
CREATE ROLE "pg_use_reserved_connections";
CREATE ROLE "pg_write_all_data";
CREATE ROLE "pg_write_server_files";
CREATE ROLE "token_roles";
GRANT TRIGGER ON "asrs"."source_report" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs"."source_report" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs"."source_report" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs"."source_report" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs"."source_report" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs"."source_report" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs"."source_report" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."aircraft" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."aircraft" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."aircraft" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."aircraft" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."aircraft" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."aircraft" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."aircraft" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."component" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."component" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."component" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."component" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."component" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."component" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."component" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."environment" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."environment" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."environment" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."environment" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."environment" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."environment" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."environment" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."event" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."event" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."event" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."event" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."event" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."event" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."event" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."event_anomaly" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."event_anomaly" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."event_anomaly" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."event_anomaly" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."event_anomaly" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."event_anomaly" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."event_anomaly" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."person" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."person" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."person" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."person" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."person" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."person" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."person" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."place" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."place" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."place" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."place" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."place" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."place" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."place" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."report" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."report" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."report" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."report" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."report" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."report" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."report" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."report_contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."report_contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."report_contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."report_contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."report_contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."report_contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."report_contributing_factor" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "asrs_erd"."report_narrative" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "asrs_erd"."report_narrative" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "asrs_erd"."report_narrative" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "asrs_erd"."report_narrative" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "asrs_erd"."report_narrative" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "asrs_erd"."report_narrative" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "asrs_erd"."report_narrative" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."account" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."account" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."invitation" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."invitation" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."jwks" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."jwks" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."member" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."member" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."organization" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."organization" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."project_config" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."project_config" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."session" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."session" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."user" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."user" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."verification" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."verification" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "playing_with_neon" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "playing_with_neon" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "playing_with_neon" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "playing_with_neon" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "playing_with_neon" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "playing_with_neon" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "playing_with_neon" TO "neondb_owner" WITH GRANT OPTION;
CREATE TABLE "playing_with_neon" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"value" real
);
CREATE TABLE "asrs"."source_report" (
	"acn" text PRIMARY KEY,
	"source_split" text NOT NULL,
	"source_row" bigint,
	"payload" jsonb NOT NULL,
	CONSTRAINT "source_report_source_split_source_row_key" UNIQUE("source_split","source_row"),
	CONSTRAINT "source_report_acn_check" CHECK ((acn ~ '^[0-9]+$'::text)),
	CONSTRAINT "source_report_check" CHECK ((NOT ((payload ->> 'acn_num_ACN'::text) IS DISTINCT FROM acn))),
	CONSTRAINT "source_report_payload_check" CHECK ((jsonb_typeof(payload) = 'object'::text)),
	CONSTRAINT "source_report_source_row_check" CHECK ((source_row >= 0))
);
CREATE TABLE "asrs_erd"."aircraft" (
	"event_id" bigint,
	"slot" integer,
	"operator" text,
	"make_model" text,
	"far_part" text,
	"flight_plan" text,
	"mission" text,
	"nav_in_use" text,
	"flight_phase" text,
	"airspace" text,
	CONSTRAINT "aircraft_pkey" PRIMARY KEY("event_id","slot"),
	CONSTRAINT "aircraft_slot_check" CHECK ((slot = ANY (ARRAY[1, 2])))
);
CREATE TABLE "asrs_erd"."component" (
	"component_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "asrs_erd"."component_component_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"event_id" bigint NOT NULL,
	"aircraft_slot" integer,
	"name" text,
	"manufacturer" text,
	"aircraft_reference" text,
	"problem" text
);
CREATE TABLE "asrs_erd"."contributing_factor" (
	"factor_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "asrs_erd"."contributing_factor_factor_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"factor" text NOT NULL CONSTRAINT "contributing_factor_factor_key" UNIQUE
);
CREATE TABLE "asrs_erd"."environment" (
	"event_id" bigint PRIMARY KEY,
	"conditions" text,
	"weather" text,
	"light" text
);
CREATE TABLE "asrs_erd"."event" (
	"event_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "asrs_erd"."event_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"acn" text NOT NULL,
	"parent_event_id" bigint,
	"anomaly" text,
	"miss_distance" text,
	"result" text,
	CONSTRAINT "event_acn_event_id_key" UNIQUE("acn","event_id"),
	CONSTRAINT "event_check" CHECK ((parent_event_id IS DISTINCT FROM event_id))
);
CREATE TABLE "asrs_erd"."event_anomaly" (
	"event_id" bigint,
	"position" bigint,
	"anomaly" text NOT NULL,
	CONSTRAINT "event_anomaly_pkey" PRIMARY KEY("event_id","position"),
	CONSTRAINT "event_anomaly_anomaly_check" CHECK ((btrim(anomaly) <> ''::text)),
	CONSTRAINT "event_anomaly_position_check" CHECK (("position" > 0))
);
CREATE TABLE "asrs_erd"."person" (
	"event_id" bigint,
	"slot" integer,
	"organization" text,
	"function" text,
	"qualification" text,
	"experience" text,
	"human_factors" text,
	"reporter_acn_raw" text,
	CONSTRAINT "person_pkey" PRIMARY KEY("event_id","slot"),
	CONSTRAINT "person_slot_check" CHECK ((slot = ANY (ARRAY[1, 2])))
);
CREATE TABLE "asrs_erd"."place" (
	"event_id" bigint PRIMARY KEY,
	"locale_reference" text,
	"state_reference" text,
	"altitude_agl_raw" text,
	"altitude_msl_raw" text
);
CREATE TABLE "asrs_erd"."report" (
	"acn" text PRIMARY KEY,
	"source_split" text NOT NULL,
	"source_row" bigint,
	"event_yyyymm" text,
	"local_time_band" text,
	"primary_problem" text,
	"synopsis" text,
	CONSTRAINT "report_source_split_source_row_key" UNIQUE("source_split","source_row"),
	CONSTRAINT "report_acn_check" CHECK ((acn ~ '^[0-9]+$'::text)),
	CONSTRAINT "report_source_row_check" CHECK ((source_row >= 0))
);
CREATE TABLE "asrs_erd"."report_contributing_factor" (
	"acn" text,
	"factor_id" bigint,
	CONSTRAINT "report_contributing_factor_pkey" PRIMARY KEY("acn","factor_id")
);
CREATE TABLE "asrs_erd"."report_narrative" (
	"acn" text,
	"slot" integer,
	"narrative" text,
	"callback" text,
	CONSTRAINT "report_narrative_pkey" PRIMARY KEY("acn","slot"),
	CONSTRAINT "report_narrative_check" CHECK (((narrative IS NOT NULL) OR (callback IS NOT NULL))),
	CONSTRAINT "report_narrative_slot_check" CHECK ((slot = ANY (ARRAY[1, 2])))
);
CREATE TABLE "neon_auth"."account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"accountId" text NOT NULL,
	"providerId" text NOT NULL,
	"userId" uuid NOT NULL,
	"accessToken" text,
	"refreshToken" text,
	"idToken" text,
	"accessTokenExpiresAt" timestamp with time zone,
	"refreshTokenExpiresAt" timestamp with time zone,
	"scope" text,
	"password" text,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone NOT NULL
);
CREATE TABLE "neon_auth"."invitation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organizationId" uuid NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"status" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"inviterId" uuid NOT NULL
);
CREATE TABLE "neon_auth"."jwks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"publicKey" text NOT NULL,
	"privateKey" text NOT NULL,
	"createdAt" timestamp with time zone NOT NULL,
	"expiresAt" timestamp with time zone,
	"alg" text,
	"crv" text
);
CREATE TABLE "neon_auth"."member" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organizationId" uuid NOT NULL,
	"userId" uuid NOT NULL,
	"role" text NOT NULL,
	"createdAt" timestamp with time zone NOT NULL
);
CREATE TABLE "neon_auth"."organization" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"slug" text NOT NULL CONSTRAINT "organization_slug_key" UNIQUE,
	"logo" text,
	"createdAt" timestamp with time zone NOT NULL,
	"metadata" text
);
CREATE TABLE "neon_auth"."project_config" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"endpoint_id" text NOT NULL CONSTRAINT "project_config_endpoint_id_key" UNIQUE,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"trusted_origins" jsonb NOT NULL,
	"social_providers" jsonb NOT NULL,
	"email_provider" jsonb,
	"email_and_password" jsonb,
	"allow_localhost" boolean NOT NULL,
	"plugin_configs" jsonb,
	"webhook_config" jsonb,
	"auth_logs_export_enabled" boolean
);
CREATE TABLE "neon_auth"."session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"expiresAt" timestamp with time zone NOT NULL,
	"token" text NOT NULL CONSTRAINT "session_token_key" UNIQUE,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone NOT NULL,
	"ipAddress" text,
	"userAgent" text,
	"userId" uuid NOT NULL,
	"impersonatedBy" text,
	"activeOrganizationId" text
);
CREATE TABLE "neon_auth"."user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"email" text NOT NULL CONSTRAINT "user_email_key" UNIQUE,
	"emailVerified" boolean NOT NULL,
	"image" text,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"role" text,
	"banned" boolean,
	"banReason" text,
	"banExpires" timestamp with time zone
);
CREATE TABLE "neon_auth"."verification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE UNIQUE INDEX "playing_with_neon_pkey" ON "playing_with_neon" ("id");
CREATE UNIQUE INDEX "source_report_pkey" ON "asrs"."source_report" ("acn");
CREATE UNIQUE INDEX "source_report_source_split_source_row_key" ON "asrs"."source_report" ("source_split","source_row");
CREATE UNIQUE INDEX "aircraft_pkey" ON "asrs_erd"."aircraft" ("event_id","slot");
CREATE UNIQUE INDEX "component_pkey" ON "asrs_erd"."component" ("component_id");
CREATE UNIQUE INDEX "contributing_factor_factor_key" ON "asrs_erd"."contributing_factor" ("factor");
CREATE UNIQUE INDEX "contributing_factor_pkey" ON "asrs_erd"."contributing_factor" ("factor_id");
CREATE UNIQUE INDEX "environment_pkey" ON "asrs_erd"."environment" ("event_id");
CREATE UNIQUE INDEX "event_acn_event_id_key" ON "asrs_erd"."event" ("acn","event_id");
CREATE UNIQUE INDEX "event_pkey" ON "asrs_erd"."event" ("event_id");
CREATE UNIQUE INDEX "event_anomaly_pkey" ON "asrs_erd"."event_anomaly" ("event_id","position");
CREATE UNIQUE INDEX "person_pkey" ON "asrs_erd"."person" ("event_id","slot");
CREATE UNIQUE INDEX "place_pkey" ON "asrs_erd"."place" ("event_id");
CREATE UNIQUE INDEX "report_pkey" ON "asrs_erd"."report" ("acn");
CREATE UNIQUE INDEX "report_source_split_source_row_key" ON "asrs_erd"."report" ("source_split","source_row");
CREATE UNIQUE INDEX "report_contributing_factor_pkey" ON "asrs_erd"."report_contributing_factor" ("acn","factor_id");
CREATE UNIQUE INDEX "report_narrative_pkey" ON "asrs_erd"."report_narrative" ("acn","slot");
CREATE UNIQUE INDEX "account_pkey" ON "neon_auth"."account" ("id");
CREATE INDEX "account_userId_idx" ON "neon_auth"."account" ("userId");
CREATE INDEX "invitation_email_idx" ON "neon_auth"."invitation" ("email");
CREATE INDEX "invitation_organizationId_idx" ON "neon_auth"."invitation" ("organizationId");
CREATE UNIQUE INDEX "invitation_pkey" ON "neon_auth"."invitation" ("id");
CREATE UNIQUE INDEX "jwks_pkey" ON "neon_auth"."jwks" ("id");
CREATE INDEX "member_organizationId_idx" ON "neon_auth"."member" ("organizationId");
CREATE UNIQUE INDEX "member_pkey" ON "neon_auth"."member" ("id");
CREATE INDEX "member_userId_idx" ON "neon_auth"."member" ("userId");
CREATE UNIQUE INDEX "organization_pkey" ON "neon_auth"."organization" ("id");
CREATE UNIQUE INDEX "organization_slug_key" ON "neon_auth"."organization" ("slug");
CREATE UNIQUE INDEX "project_config_endpoint_id_key" ON "neon_auth"."project_config" ("endpoint_id");
CREATE UNIQUE INDEX "project_config_pkey" ON "neon_auth"."project_config" ("id");
CREATE UNIQUE INDEX "session_pkey" ON "neon_auth"."session" ("id");
CREATE UNIQUE INDEX "session_token_key" ON "neon_auth"."session" ("token");
CREATE INDEX "session_userId_idx" ON "neon_auth"."session" ("userId");
CREATE UNIQUE INDEX "user_email_key" ON "neon_auth"."user" ("email");
CREATE UNIQUE INDEX "user_pkey" ON "neon_auth"."user" ("id");
CREATE INDEX "verification_identifier_idx" ON "neon_auth"."verification" ("identifier");
CREATE UNIQUE INDEX "verification_pkey" ON "neon_auth"."verification" ("id");
ALTER TABLE "asrs_erd"."aircraft" ADD CONSTRAINT "aircraft_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "asrs_erd"."event"("event_id") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."component" ADD CONSTRAINT "component_event_id_aircraft_slot_fkey" FOREIGN KEY ("event_id","aircraft_slot") REFERENCES "asrs_erd"."aircraft"("event_id","slot");
ALTER TABLE "asrs_erd"."component" ADD CONSTRAINT "component_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "asrs_erd"."event"("event_id") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."environment" ADD CONSTRAINT "environment_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "asrs_erd"."event"("event_id") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."event" ADD CONSTRAINT "event_acn_fkey" FOREIGN KEY ("acn") REFERENCES "asrs_erd"."report"("acn") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."event" ADD CONSTRAINT "event_acn_parent_event_id_fkey" FOREIGN KEY ("acn","parent_event_id") REFERENCES "asrs_erd"."event"("acn","event_id");
ALTER TABLE "asrs_erd"."event_anomaly" ADD CONSTRAINT "event_anomaly_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "asrs_erd"."event"("event_id") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."person" ADD CONSTRAINT "person_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "asrs_erd"."event"("event_id") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."place" ADD CONSTRAINT "place_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "asrs_erd"."event"("event_id") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."report_contributing_factor" ADD CONSTRAINT "report_contributing_factor_acn_fkey" FOREIGN KEY ("acn") REFERENCES "asrs_erd"."report"("acn") ON DELETE CASCADE;
ALTER TABLE "asrs_erd"."report_contributing_factor" ADD CONSTRAINT "report_contributing_factor_factor_id_fkey" FOREIGN KEY ("factor_id") REFERENCES "asrs_erd"."contributing_factor"("factor_id");
ALTER TABLE "asrs_erd"."report_narrative" ADD CONSTRAINT "report_narrative_acn_fkey" FOREIGN KEY ("acn") REFERENCES "asrs_erd"."report"("acn") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."invitation" ADD CONSTRAINT "invitation_inviterId_fkey" FOREIGN KEY ("inviterId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."invitation" ADD CONSTRAINT "invitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "neon_auth"."organization"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."member" ADD CONSTRAINT "member_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "neon_auth"."organization"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."member" ADD CONSTRAINT "member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;
CREATE VIEW "asrs"."aircraft" TABLESPACE asrs AS (SELECT r.acn, s.slot, NULLIF(r.payload ->> (p.prefix || '.1_Aircraft Operator'::text), ''::text) AS operator, NULLIF(r.payload ->> (p.prefix || '.2_Make Model Name'::text), ''::text) AS make_model, NULLIF(r.payload ->> (p.prefix || '.5_Operating Under FAR Part'::text), ''::text) AS far_part, NULLIF(r.payload ->> (p.prefix || '.6_Flight Plan'::text), ''::text) AS flight_plan, NULLIF(r.payload ->> (p.prefix || '.7_Mission'::text), ''::text) AS mission, NULLIF(r.payload ->> (p.prefix || '.8_Nav In Use'::text), ''::text) AS nav_in_use, NULLIF(r.payload ->> (p.prefix || '.9_Flight Phase'::text), ''::text) AS flight_phase, NULLIF(r.payload ->> (p.prefix || '.11_Airspace'::text), ''::text) AS airspace FROM asrs.source_report r CROSS JOIN ( VALUES (1), (2)) s(slot) CROSS JOIN LATERAL ( VALUES ('Aircraft '::text || s.slot)) p(prefix) WHERE (EXISTS ( SELECT 1 FROM jsonb_each_text(r.payload) f(k, v) WHERE (starts_with(f.k, p.prefix || '_'::text) OR starts_with(f.k, p.prefix || '.'::text)) AND NULLIF(btrim(f.v), ''::text) IS NOT NULL)));
CREATE VIEW "asrs"."component" TABLESPACE asrs AS (SELECT acn, NULLIF(payload ->> 'Component_Aircraft Component'::text, ''::text) AS name, NULLIF(payload ->> 'Component.1_Manufacturer'::text, ''::text) AS manufacturer, NULLIF(payload ->> 'Component.2_Aircraft Reference'::text, ''::text) AS aircraft_reference, NULLIF(payload ->> 'Component.3_Problem'::text, ''::text) AS problem FROM asrs.source_report WHERE COALESCE(NULLIF(payload ->> 'Component_Aircraft Component'::text, ''::text), NULLIF(payload ->> 'Component.1_Manufacturer'::text, ''::text), NULLIF(payload ->> 'Component.2_Aircraft Reference'::text, ''::text), NULLIF(payload ->> 'Component.3_Problem'::text, ''::text)) IS NOT NULL);
CREATE VIEW "asrs"."contributing_factor" TABLESPACE asrs AS (SELECT DISTINCT r.acn, btrim(f.value) AS factor FROM asrs.source_report r CROSS JOIN LATERAL regexp_split_to_table(r.payload ->> 'Assessments_Contributing Factors / Situations'::text, chr(59)) f(value) WHERE btrim(f.value) <> ''::text);
CREATE VIEW "asrs"."environment" TABLESPACE asrs AS (SELECT acn, NULLIF(payload ->> 'Environment_Flight Conditions'::text, ''::text) AS conditions, NULLIF(payload ->> 'Environment.1_Weather Elements / Visibility'::text, ''::text) AS weather, NULLIF(payload ->> 'Environment.3_Light'::text, ''::text) AS light FROM asrs.source_report);
CREATE VIEW "asrs"."event" TABLESPACE asrs AS (SELECT acn, NULLIF(payload ->> 'Events_Anomaly'::text, ''::text) AS anomaly, NULLIF(payload ->> 'Events.1_Miss Distance'::text, ''::text) AS miss_distance, NULLIF(payload ->> 'Events.5_Result'::text, ''::text) AS result FROM asrs.source_report);
CREATE VIEW "asrs"."person" TABLESPACE asrs AS (SELECT r.acn, s.slot, NULLIF(r.payload ->> (p.prefix || '.2_Reporter Organization'::text), ''::text) AS organization, NULLIF(r.payload ->> (p.prefix || '.3_Function'::text), ''::text) AS function, NULLIF(r.payload ->> (p.prefix || '.4_Qualification'::text), ''::text) AS qualification, NULLIF(r.payload ->> (p.prefix || '.5_Experience'::text), ''::text) AS experience, NULLIF(r.payload ->> (p.prefix || '.7_Human Factors'::text), ''::text) AS human_factors, NULLIF(r.payload ->> (p.prefix || '.10_ASRS Report Number.Accession Number'::text), ''::text) AS reporter_acn_raw FROM asrs.source_report r CROSS JOIN ( VALUES (1), (2)) s(slot) CROSS JOIN LATERAL ( VALUES ('Person '::text || s.slot)) p(prefix) WHERE (EXISTS ( SELECT 1 FROM jsonb_each_text(r.payload) f(k, v) WHERE (starts_with(f.k, p.prefix || '_'::text) OR starts_with(f.k, p.prefix || '.'::text)) AND NULLIF(btrim(f.v), ''::text) IS NOT NULL)));
CREATE VIEW "asrs"."place" TABLESPACE asrs AS (SELECT acn, NULLIF(payload ->> 'Place_Locale Reference'::text, ''::text) AS locale_reference, NULLIF(payload ->> 'Place.1_State Reference'::text, ''::text) AS state_reference, NULLIF(payload ->> 'Place.4_Altitude.AGL.Single Value'::text, ''::text) AS altitude_agl_raw, NULLIF(payload ->> 'Place.5_Altitude.MSL.Single Value'::text, ''::text) AS altitude_msl_raw FROM asrs.source_report);
CREATE VIEW "asrs"."report" TABLESPACE asrs AS (SELECT acn, source_split, source_row, NULLIF(payload ->> 'Time_Date'::text, ''::text) AS event_yyyymm, NULLIF(payload ->> 'Time.1_Local Time Of Day'::text, ''::text) AS local_time_band, NULLIF(payload ->> 'Assessments.1_Primary Problem'::text, ''::text) AS primary_problem, NULLIF(payload ->> 'Report 1.2_Synopsis'::text, ''::text) AS synopsis FROM asrs.source_report);
CREATE VIEW "asrs"."report_narrative" TABLESPACE asrs AS (SELECT r.acn, n.slot, n.narrative, n.callback FROM asrs.source_report r CROSS JOIN LATERAL ( VALUES (1,NULLIF(r.payload ->> 'Report 1_Narrative'::text, ''::text),NULLIF(r.payload ->> 'Report 1.1_Callback'::text, ''::text)), (2,NULLIF(r.payload ->> 'Report 2_Narrative'::text, ''::text),NULLIF(r.payload ->> 'Report 2.1_Callback'::text, ''::text))) n(slot, narrative, callback) WHERE n.narrative IS NOT NULL OR n.callback IS NOT NULL);