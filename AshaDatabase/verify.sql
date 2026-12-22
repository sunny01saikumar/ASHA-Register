BEGIN;
CREATE ROLE asha_test_app NOLOGIN;
GRANT USAGE ON SCHEMA asha TO asha_test_app;
GRANT SELECT,INSERT ON asha.workers TO asha_test_app;
GRANT SELECT,INSERT,UPDATE ON asha.patient_visits TO asha_test_app;
INSERT INTO asha.workers(worker_id,worker_code,village_area,status,auth_subject)
VALUES ('00000000-0000-4000-8000-000000000001','DEMO-A','Sample','active','test-A'),
('00000000-0000-4000-8000-000000000002','DEMO-B','Sample','active','test-B');
SET LOCAL ROLE asha_test_app;
SET LOCAL asha.subject='test-A';
INSERT INTO asha.patient_visits(worker_id,device_visit_id,person_ref,visit_date,patient_name,address,age_years)
SELECT worker_id,'v1','p1','2026-01-31','నమూనా','Example',25 FROM asha.workers;
DO $$
BEGIN
 IF (SELECT count(*) FROM asha.patient_visits)<>1 THEN RAISE EXCEPTION 'own visits'; END IF;
 BEGIN
 INSERT INTO asha.patient_visits(worker_id,device_visit_id,person_ref,visit_date,patient_name,address)
 SELECT worker_id,'v1','p1',CURRENT_DATE,'Sample','Test' FROM asha.workers;
 RAISE EXCEPTION 'duplicate accepted';
 EXCEPTION WHEN unique_violation THEN NULL; END;
END $$;
SET LOCAL asha.subject='test-B';
DO $$
BEGIN
 IF EXISTS(SELECT FROM asha.patient_visits) THEN RAISE EXCEPTION 'cross-worker read'; END IF;
 BEGIN
 INSERT INTO asha.patient_visits(worker_id,device_visit_id,person_ref,visit_date,patient_name,address)
 VALUES ('00000000-0000-4000-8000-000000000001','v2','p2',CURRENT_DATE,'Sample','Test');
 RAISE EXCEPTION 'cross-worker insert';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SET LOCAL asha.subject='test-C';
INSERT INTO asha.workers(worker_code,village_area,auth_subject) VALUES ('Test-C','Example','test-C');
DO $$
BEGIN
 IF (SELECT status FROM asha.workers) IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'registration failure'; END IF;
 BEGIN
 INSERT INTO asha.patient_visits(worker_id,device_visit_id,person_ref,visit_date,patient_name,address)
 SELECT worker_id,'v1','p1',CURRENT_DATE,'Sample','Test' FROM asha.workers;
 RAISE EXCEPTION 'pending write';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
SELECT (SELECT count(*) FROM asha.workers) AS workers,(SELECT count(*) FROM asha.patient_visits) AS visits;
