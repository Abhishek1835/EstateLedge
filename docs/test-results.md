# Test Results Log

**Student Name:** `[YOUR NAME]`  
**Student ID:** `[YOUR ID]`  
**Date:** `[DD-MM-YYYY]`

> Note: Automated Java/Maven tests and live server checks could not be executed in this sandbox environment because `java.exe` / `mvn` hung in the sandbox. Run the commands in `README.md` on your machine and record the actual results below.

| Test Case | Steps / Input | Expected | Actual | Pass/Fail |
|-----------|---------------|----------|--------|-----------|
| Backend unit tests (`LeaseServiceTest`, `MaintenanceRequestServiceTest`, `DeletionRulesTest`) | `cd backend && mvn test` | All unit tests pass | Pending your local run | Pending |
| Import schema & sample data | Run `database/schema.sql` and `database/sample-data.sql` in MySQL 8 | 5 tables created with FKs; 3 properties, 15 units, 10 tenants, 12 leases, 8 requests | Pending your local run | Pending |
| Create property, unit, tenant | Use UI or Postman `POST /api/properties`, `/api/units`, `/api/tenants` | Returns `201 Created`, records persist in MySQL | Pending your local run | Pending |
| Create lease marks unit OCCUPIED | Create ACTIVE lease on a VACANT unit | Lease `201`, unit status changes to `OCCUPIED` | Pending your local run | Pending |
| Reject overlapping lease | `POST /api/leases` with dates overlapping existing non-terminated lease | `409 Conflict` with clear message, nothing saved | Pending your local run | Pending |
| Maintenance forward workflow | Advance `OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED` with notes | Each step `200 OK`; skipping steps returns `409`; resolving without notes returns `400` | Pending your local run | Pending |
| Deletion & deactivation rules | Try deleting property with active lease, unit with history, tenant with history, started lease, non-OPEN request | All return `409 Conflict` with clear message | Pending your local run | Pending |
| Dashboard vacancy & 60-day expiry | Open `http://localhost:4200` Dashboard | Shows live counts, expiring leases within 60 days, vacant units, overdue > 7 days requests | Pending your local run | Pending |
| Persistence across restart | Restart Spring Boot backend and refresh browser | All created/updated records remain intact | Pending your local run | Pending |
