-- Verification queries for Property Rental and Lease Administration System
USE property_rental_db;

-- 1. Row counts across all 5 tables
SELECT 'properties' AS tbl, COUNT(*) AS row_count FROM properties
UNION ALL SELECT 'rental_units', COUNT(*) FROM rental_units
UNION ALL SELECT 'tenants', COUNT(*) FROM tenants
UNION ALL SELECT 'leases', COUNT(*) FROM leases
UNION ALL SELECT 'maintenance_requests', COUNT(*) FROM maintenance_requests;

-- 2. Occupancy breakdown
SELECT unit_status, COUNT(*) AS units FROM rental_units GROUP BY unit_status;

-- 3. Lease status breakdown & expiring within 60 days
SELECT lease_status, COUNT(*) AS leases FROM leases GROUP BY lease_status;
SELECT COUNT(*) AS expiring_within_60_days
FROM leases
WHERE lease_status = 'ACTIVE' AND end_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY);

-- 4. Overlap check (MUST return 0)
SELECT COUNT(*) AS overlapping_lease_pairs
FROM leases a
JOIN leases b
  ON a.unit_id = b.unit_id
 AND a.lease_id < b.lease_id
 AND a.lease_status <> 'TERMINATED'
 AND b.lease_status <> 'TERMINATED'
 AND a.start_date <= b.end_date
 AND a.end_date >= b.start_date;

-- 5. Unit status mismatch check (MUST return 0)
SELECT COUNT(*) AS unit_status_mismatches
FROM rental_units u
WHERE u.unit_status <> 'INACTIVE'
  AND u.unit_status <> IF(
    EXISTS (
      SELECT 1 FROM leases l
      WHERE l.unit_id = u.unit_id
        AND l.lease_status <> 'TERMINATED'
        AND CURDATE() BETWEEN l.start_date AND l.end_date
    ), 'OCCUPIED', 'VACANT');

-- 6. Maintenance requests without covering lease on request_date (MUST return 0)
SELECT COUNT(*) AS orphan_maintenance_requests
FROM maintenance_requests m
WHERE NOT EXISTS (
  SELECT 1 FROM leases l
  WHERE l.unit_id = m.unit_id
    AND l.tenant_id = m.tenant_id
    AND m.request_date BETWEEN l.start_date AND l.end_date
);
