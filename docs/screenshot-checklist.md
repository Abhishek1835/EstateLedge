# Screenshot Checklist

**Student Name:** `[YOUR NAME]`  
**Student ID:** `[YOUR ID]`  
**Batch:** `[YOUR BATCH]`

Capture the following screenshots for your project submission:

1. **Project Structure** — VS Code / File Explorer showing `/database`, `/backend`, `/frontend`, `/postman`, `/docs`, and `README.md`.
2. **Dashboard** — Full view of `http://localhost:4200` showing KPI tiles, leases expiring within 60 days, vacant units, and overdue requests (> 7 days).
3. **Create Flow** — Creating a new Property, Unit, Tenant, or Lease form with clean validation (include an overlap error screenshot if demonstrating business rules).
4. **List & Detail Views** — Units list (filtered) and a Lease Detail or Property Detail page showing linked child records and breadcrumbs.
5. **Update Flow** — Editing a record (e.g., Unit rent or Tenant phone) and showing the updated value after browser refresh.
6. **Delete / Deactivate Flow** — Confirmation dialog or a blocked `409` error banner when attempting to delete a unit/tenant with history.
7. **Postman Tests** — Screenshots of `GET /api/dashboard/summary` (200), `POST /api/leases` overlap rejection (409), `PUT /api/maintenance-requests/{id}/status` (200), and `DELETE` rejection (409).
8. **MySQL Tables & Foreign Keys** — Output of `SHOW TABLES;` and `SHOW CREATE TABLE leases;` / `SHOW CREATE TABLE rental_units;` showing InnoDB engine, `DECIMAL(12,2)`, `DATE`, unique keys, and `ON DELETE RESTRICT` foreign keys.
