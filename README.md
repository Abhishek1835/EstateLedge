# Property Rental and Lease Administration System

**Student Name:** `AAISHA YADAV | ABEER AGRAWAL | ABHISHEK BIRADAR | ADITI KHARE`  
**Student ID:** `1BM25AI001 | 1BM25AI002 | 1BM25AI005 | 1BM25AI012`  
**Batch:** `BE AI/ML 2029`  

---

## 1. Problem & Objective
Property managers frequently track buildings, rental units, tenants, leases, and maintenance issues across disconnected spreadsheets. This system centralizes those five core records into a single web application backed by MySQL so office staff can:
- Identify vacant and occupied units immediately.
- Track active leases and spot leases expiring within 60 days.
- Prevent double-booked/overlapping leases using database row locking.
- Track maintenance requests through a strict forward workflow.

## 2. Target Users & Scope
- **Users:** Property Manager, Leasing Coordinator, Maintenance Coordinator.
- **Tenants** exist purely as records (no tenant login portal).
- **Out of scope:** Online rent payments, legal document signing, tenant portal, authentication/security.

## 3. Tech Stack
- **Database:** MySQL 8+ (InnoDB, 5 exact tables, no cascading deletes)
- **Backend:** Java 17+, Spring Boot 3.4.5, Spring Web, Spring Data JPA, Bean Validation, Maven
- **Frontend:** Angular 19 (compatible with Node 24), TypeScript, Reactive Forms, HttpClient, Bootstrap 5 + custom cream SCSS theme

## 4. Folder Structure
```
/database   schema.sql, sample-data.sql
/backend    Spring Boot REST API (controller -> service -> repository)
/frontend   Angular 19 web application (http://localhost:4200)
/postman    Postman collection with success and rejected test cases
/docs       ER-diagram.md, test-results.md, screenshot-checklist.md
```

## 5. Setup & Run Steps (Windows PowerShell)

### Step 1: Import Database Schema & Sample Data
Run inside PowerShell (enter your MySQL root password when prompted):
```powershell
mysql -u root -p -e "source C:/Users/Abhishek/Desktop/Project3/database/schema.sql"
mysql -u root -p -e "source C:/Users/Abhishek/Desktop/Project3/database/sample-data.sql"
```

### Step 2: Run the Backend (`http://localhost:8080`)
Set your MySQL credentials as environment variables (never hardcode passwords):
```powershell
cd c:\Users\Abhishek\Desktop\Project3\backend
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```

Run backend unit tests:
```powershell
cd c:\Users\Abhishek\Desktop\Project3\backend
mvn test
```

### Step 3: Run the Frontend (`http://localhost:4200`)
In a **new** PowerShell window:
```powershell
cd c:\Users\Abhishek\Desktop\Project3\frontend
$env:NG_CLI_ANALYTICS="false"
npm install
npm start
```
Then open **http://localhost:4200** in your browser.

---

## 6. REST API Summary
| Resource | Endpoints |
|----------|-----------|
| Dashboard | `GET /api/dashboard/summary` |
| Properties | `GET/POST /api/properties`, `GET/PUT/DELETE /api/properties/{id}`, `GET /api/properties/{id}/units` |
| Units | `GET/POST /api/units`, `GET/PUT/DELETE /api/units/{id}`, `GET /api/units/{id}/leases`, `GET /api/units/{id}/maintenance-requests` |
| Tenants | `GET/POST /api/tenants`, `GET/PUT/DELETE /api/tenants/{id}`, `GET /api/tenants/{id}/leases`, `GET /api/tenants/{id}/maintenance-requests` |
| Leases | `GET/POST /api/leases`, `GET/PUT/DELETE /api/leases/{id}`, `POST /api/leases/{id}/renew`, `POST /api/leases/{id}/terminate` |
| Maintenance | `GET/POST /api/maintenance-requests`, `GET/PUT/DELETE /api/maintenance-requests/{id}`, `PUT /api/maintenance-requests/{id}/status` |

All list endpoints support `search`, entity-specific filters, `page`, `size`, `sortBy`, and `sortDir`. Errors use a single JSON format: `{timestamp, status, message, fieldErrors}`.

## 7. Key Business Rules (Enforced in Service Layer)
1. **Dates & Money:** `endDate > startDate`, `monthlyRent > 0`, `depositAmount >= 0`.
2. **No Overlap:** Non-terminated leases on the same unit cannot overlap (`newStart <= existingEnd AND newEnd >= existingStart`). Enforced on create, edit, and renew with a `PESSIMISTIC_WRITE` row lock on `rental_units`.
3. **Active Only:** Leases cannot be created on `INACTIVE` units or inactive properties.
4. **Automatic Occupancy:** Lease status follows dates; unit status (`VACANT` VS `OCCUPIED`) is recalculated after every lease change, on startup, and daily via `@Scheduled`. Users cannot set `OCCUPIED` manually.
5. **Renew & Terminate:** Renewal starts `oldEndDate + 1 day`. Early termination sets status `TERMINATED`, sets `endDate` to the termination date, and frees the unit.
6. **Maintenance Workflow:** Forward-only (`OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED`); `resolutionNotes` required to resolve. Creation requires an `ACTIVE` lease for that tenant on that unit.
7. **Deletion / Deactivation:**
   - Units/tenants with lease or maintenance history cannot be deleted (`409`).
   - Properties with units are deactivated (not deleted); blocked if any unit has an `ACTIVE` or `UPCOMING` lease (`409`).
   - Units without active or upcoming leases can be set `INACTIVE`.
   - Leases can be deleted only if not started (`startDate > today`); otherwise terminate them.
   - Maintenance requests can be deleted only while `OPEN`.

## My contribution
I have successfully cloned and updated this repository.
