-- For a trusted backend. Bind $1 to the worker UUID and $2 to any date in the month.
SELECT patient_name AS "Name", father_husband_name AS "Father/Husband Name",
       age_years AS "Age", address AS "Address", disease AS "Disease", medicine AS "Medicine"
FROM asha.patient_visits
WHERE worker_id = $1::uuid
  AND visit_date >= date_trunc('month', $2::date::timestamp)::date
  AND visit_date < (date_trunc('month', $2::date::timestamp)+interval '1 month')::date
ORDER BY visit_date,created_at,visit_id;
