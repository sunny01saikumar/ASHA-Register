-- ASHA Register v1 | PostgreSQL 15+ | Run once as database owner.
-- No worker logins or clinical records are included.
BEGIN;
CREATE SCHEMA asha;
REVOKE ALL ON SCHEMA asha FROM PUBLIC;

CREATE TABLE asha.workers (
    worker_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_code varchar(32) NOT NULL CHECK (length(btrim(worker_code)) > 0),
    village_area varchar(100) NOT NULL CHECK (length(btrim(village_area)) > 0),
    worker_name varchar(120),
    auth_subject text UNIQUE CHECK (length(btrim(auth_subject)) > 0),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended')),
    registered_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (status <> 'active' OR auth_subject IS NOT NULL)
);
CREATE UNIQUE INDEX workers_code_unique ON asha.workers(lower(btrim(worker_code)));

CREATE TABLE asha.patient_visits (
    visit_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id uuid NOT NULL REFERENCES asha.workers(worker_id) ON DELETE RESTRICT,
    device_visit_id varchar(128) NOT NULL CHECK (length(btrim(device_visit_id)) > 0),
    person_ref varchar(128) NOT NULL CHECK (length(btrim(person_ref)) > 0),
    visit_date date NOT NULL,
    patient_name varchar(100) NOT NULL CHECK (length(btrim(patient_name)) > 0),
    father_husband_name varchar(100),
    age_years smallint CHECK (age_years BETWEEN 0 AND 130),
    address varchar(350) NOT NULL CHECK (length(btrim(address)) > 0),
    disease varchar(350),
    medicine varchar(350),
    next_visit_date date CHECK (next_visit_date > visit_date),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (worker_id, device_visit_id)
);
CREATE INDEX visits_by_worker_date ON asha.patient_visits(worker_id,visit_date);
CREATE INDEX visits_by_person ON asha.patient_visits(worker_id,person_ref,visit_date DESC);
CREATE INDEX visits_due ON asha.patient_visits(worker_id,next_visit_date) WHERE next_visit_date IS NOT NULL;

CREATE FUNCTION asha.touch_updated_at() RETURNS trigger LANGUAGE plpgsql
SET search_path = pg_catalog AS $$
BEGIN
    NEW.updated_at := clock_timestamp();
    RETURN NEW;
END;
$$;
CREATE TRIGGER worker_changed BEFORE UPDATE ON asha.workers
    FOR EACH ROW EXECUTE FUNCTION asha.touch_updated_at();
CREATE TRIGGER visit_changed BEFORE UPDATE ON asha.patient_visits
    FOR EACH ROW EXECUTE FUNCTION asha.touch_updated_at();

-- The trusted backend must verify the signed-in user before setting
-- asha.subject locally within EACH transaction. Never expose a SQL login to the APK.
ALTER TABLE asha.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE asha.patient_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_registration ON asha.workers FOR SELECT
    USING (auth_subject = NULLIF(current_setting('asha.subject',true),''));
CREATE POLICY pending_signup ON asha.workers FOR INSERT
    WITH CHECK (status = 'pending' AND auth_subject = NULLIF(current_setting('asha.subject',true),''));
CREATE POLICY own_active_visits ON asha.patient_visits FOR ALL
    USING (EXISTS (
        SELECT 1 FROM asha.workers w
        WHERE w.worker_id=patient_visits.worker_id AND w.status='active'
        AND w.auth_subject=NULLIF(current_setting('asha.subject',true),'')
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM asha.workers w
        WHERE w.worker_id=patient_visits.worker_id AND w.status='active'
        AND w.auth_subject=NULLIF(current_setting('asha.subject',true),'')
    ));
REVOKE ALL ON ALL TABLES IN SCHEMA asha FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA asha FROM PUBLIC;
COMMIT;
SELECT table_schema, table_name FROM information_schema.tables
WHERE table_schema='asha' ORDER BY table_name;
