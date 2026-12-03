-- Table definitions and foreign keys from the supplied schema2.sql. No roles, grants, auth tables, or duplicate indexes.
CREATE SCHEMA asrs; CREATE SCHEMA asrs_erd;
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