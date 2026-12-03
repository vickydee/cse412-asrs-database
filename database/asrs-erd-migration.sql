CREATE SCHEMA asrs_erd;

CREATE TABLE asrs_erd.report (
 acn text PRIMARY KEY CHECK (acn ~ '^[0-9]+$'),
 source_split text NOT NULL,
 source_row bigint CHECK (source_row >= 0),
 event_yyyymm text,
 local_time_band text,
 primary_problem text,
 synopsis text,
 UNIQUE (source_split, source_row)
);

CREATE TABLE asrs_erd.report_narrative (
 acn text REFERENCES asrs_erd.report(acn) ON DELETE CASCADE,
 slot integer CHECK (slot IN (1, 2)),
 narrative text,
 callback text,
 PRIMARY KEY (acn, slot),
 CHECK (narrative IS NOT NULL OR callback IS NOT NULL)
);

CREATE TABLE asrs_erd.event (
 event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 acn text NOT NULL REFERENCES asrs_erd.report(acn) ON DELETE CASCADE,
 parent_event_id bigint,
 anomaly text,
 miss_distance text,
 result text,
 UNIQUE (acn, event_id),
 FOREIGN KEY (acn, parent_event_id) REFERENCES asrs_erd.event(acn, event_id),
 CHECK (parent_event_id IS DISTINCT FROM event_id)
);

CREATE TABLE asrs_erd.event_anomaly (
 event_id bigint REFERENCES asrs_erd.event(event_id) ON DELETE CASCADE,
 position bigint CHECK (position > 0),
 anomaly text NOT NULL CHECK (btrim(anomaly) <> ''),
 PRIMARY KEY (event_id, position)
);

CREATE TABLE asrs_erd.place (
 event_id bigint PRIMARY KEY REFERENCES asrs_erd.event(event_id) ON DELETE CASCADE,
 locale_reference text,
 state_reference text,
 altitude_agl_raw text,
 altitude_msl_raw text
);

CREATE TABLE asrs_erd.environment (
 event_id bigint PRIMARY KEY REFERENCES asrs_erd.event(event_id) ON DELETE CASCADE,
 conditions text,
 weather text,
 light text
);

CREATE TABLE asrs_erd.aircraft (
 event_id bigint REFERENCES asrs_erd.event(event_id) ON DELETE CASCADE,
 slot integer CHECK (slot IN (1, 2)),
 operator text,
 make_model text,
 far_part text,
 flight_plan text,
 mission text,
 nav_in_use text,
 flight_phase text,
 airspace text,
 PRIMARY KEY (event_id, slot)
);

CREATE TABLE asrs_erd.person (
 event_id bigint REFERENCES asrs_erd.event(event_id) ON DELETE CASCADE,
 slot integer CHECK (slot IN (1, 2)),
 organization text,
 function text,
 qualification text,
 experience text,
 human_factors text,
 reporter_acn_raw text,
 PRIMARY KEY (event_id, slot)
);

CREATE TABLE asrs_erd.component (
 component_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 event_id bigint NOT NULL REFERENCES asrs_erd.event(event_id) ON DELETE CASCADE,
 aircraft_slot integer,
 name text,
 manufacturer text,
 aircraft_reference text,
 problem text,
 FOREIGN KEY (event_id, aircraft_slot) REFERENCES asrs_erd.aircraft(event_id, slot)
);

CREATE TABLE asrs_erd.contributing_factor (
 factor_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 factor text NOT NULL UNIQUE
);

CREATE TABLE asrs_erd.report_contributing_factor (
 acn text REFERENCES asrs_erd.report(acn) ON DELETE CASCADE,
 factor_id bigint REFERENCES asrs_erd.contributing_factor(factor_id),
 PRIMARY KEY (acn, factor_id)
);

INSERT INTO asrs_erd.report (acn, source_split, source_row, event_yyyymm, local_time_band, primary_problem, synopsis)
 SELECT acn, source_split, source_row, event_yyyymm, local_time_band, primary_problem, synopsis FROM asrs.report;

INSERT INTO asrs_erd.report_narrative (acn, slot, narrative, callback)
 SELECT acn, slot, narrative, callback FROM asrs.report_narrative;

INSERT INTO asrs_erd.event (acn, anomaly, miss_distance, result)
 SELECT acn, anomaly, miss_distance, result FROM asrs.event;

INSERT INTO asrs_erd.event_anomaly (event_id, position, anomaly)
 SELECT e.event_id, a.position, btrim(a.label)
 FROM asrs_erd.event e
 CROSS JOIN LATERAL string_to_table(e.anomaly, chr(59)) WITH ORDINALITY AS a(label, position)
 WHERE btrim(a.label) <> '';

INSERT INTO asrs_erd.place (event_id, locale_reference, state_reference, altitude_agl_raw, altitude_msl_raw)
 SELECT e.event_id, p.locale_reference, p.state_reference, p.altitude_agl_raw, p.altitude_msl_raw
 FROM asrs.place p JOIN asrs_erd.event e USING (acn);

INSERT INTO asrs_erd.environment (event_id, conditions, weather, light)
 SELECT e.event_id, v.conditions, v.weather, v.light
 FROM asrs.environment v JOIN asrs_erd.event e USING (acn);

INSERT INTO asrs_erd.aircraft (event_id, slot, operator, make_model, far_part, flight_plan, mission, nav_in_use, flight_phase, airspace)
 SELECT e.event_id, a.slot, a.operator, a.make_model, a.far_part, a.flight_plan, a.mission, a.nav_in_use, a.flight_phase, a.airspace
 FROM asrs.aircraft a JOIN asrs_erd.event e USING (acn);

INSERT INTO asrs_erd.person (event_id, slot, organization, function, qualification, experience, human_factors, reporter_acn_raw)
 SELECT e.event_id, p.slot, p.organization, p.function, p.qualification, p.experience, p.human_factors, p.reporter_acn_raw
 FROM asrs.person p JOIN asrs_erd.event e USING (acn);

INSERT INTO asrs_erd.component (event_id, name, manufacturer, aircraft_reference, problem)
 SELECT e.event_id, c.name, c.manufacturer, c.aircraft_reference, c.problem
 FROM asrs.component c JOIN asrs_erd.event e USING (acn);

INSERT INTO asrs_erd.contributing_factor (factor)
 SELECT DISTINCT factor FROM asrs.contributing_factor;

INSERT INTO asrs_erd.report_contributing_factor (acn, factor_id)
 SELECT s.acn, f.factor_id FROM asrs.contributing_factor s JOIN asrs_erd.contributing_factor f USING (factor);

DO $$
BEGIN
 IF (SELECT count(*) FROM asrs_erd.report) <> (SELECT count(*) FROM asrs.report) THEN RAISE EXCEPTION 'report count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.event) <> (SELECT count(*) FROM asrs.event) THEN RAISE EXCEPTION 'event count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.report_narrative) <> (SELECT count(*) FROM asrs.report_narrative) THEN RAISE EXCEPTION 'report_narrative count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.place) <> (SELECT count(*) FROM asrs.place) THEN RAISE EXCEPTION 'place count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.environment) <> (SELECT count(*) FROM asrs.environment) THEN RAISE EXCEPTION 'environment count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.aircraft) <> (SELECT count(*) FROM asrs.aircraft) THEN RAISE EXCEPTION 'aircraft count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.person) <> (SELECT count(*) FROM asrs.person) THEN RAISE EXCEPTION 'person count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.component) <> (SELECT count(*) FROM asrs.component) THEN RAISE EXCEPTION 'component count mismatch'; END IF;
 IF (SELECT count(*) FROM asrs_erd.report_contributing_factor) <> (SELECT count(*) FROM asrs.contributing_factor) THEN RAISE EXCEPTION 'report_contributing_factor count mismatch'; END IF;
END $$;
