# Entity-Relationship Diagram

The database uses **MySQL 8+ InnoDB** with **exactly five tables** and **no cascading deletes** (`ON DELETE RESTRICT`).

```mermaid
erDiagram
    PROPERTIES ||--o{ RENTAL_UNITS : "contains (1 to 0..*)"
    RENTAL_UNITS ||--o{ LEASES : "leased under (1 to 0..*)"
    TENANTS ||--o{ LEASES : "signs (1 to 0..*)"
    RENTAL_UNITS ||--o{ MAINTENANCE_REQUESTS : "has (1 to 0..*)"
    TENANTS ||--o{ MAINTENANCE_REQUESTS : "logs (1 to 0..*)"

    PROPERTIES {
        BIGINT property_id PK "AUTO_INCREMENT"
        VARCHAR property_code UK "NOT NULL"
        VARCHAR property_name "NOT NULL"
        VARCHAR property_type "NOT NULL"
        VARCHAR address "NOT NULL"
        VARCHAR city "NOT NULL"
        VARCHAR manager_name "NOT NULL"
        TINYINT active "NOT NULL DEFAULT 1"
    }

    RENTAL_UNITS {
        BIGINT unit_id PK "AUTO_INCREMENT"
        BIGINT property_id FK "NOT NULL"
        VARCHAR unit_number "NOT NULL, UK with property_id"
        INT floor "NOT NULL"
        INT bedrooms "NOT NULL"
        DECIMAL monthly_rent "DECIMAL(12,2) NOT NULL"
        VARCHAR unit_status "VACANT | OCCUPIED | INACTIVE"
    }

    TENANTS {
        BIGINT tenant_id PK "AUTO_INCREMENT"
        VARCHAR tenant_code UK "NOT NULL"
        VARCHAR full_name "NOT NULL"
        VARCHAR phone "NOT NULL"
        VARCHAR email UK "NOT NULL"
        VARCHAR current_address "NOT NULL"
    }

    LEASES {
        BIGINT lease_id PK "AUTO_INCREMENT"
        VARCHAR lease_number UK "NOT NULL"
        BIGINT unit_id FK "NOT NULL"
        BIGINT tenant_id FK "NOT NULL"
        DATE start_date "NOT NULL"
        DATE end_date "NOT NULL"
        DECIMAL monthly_rent "DECIMAL(12,2) NOT NULL"
        DECIMAL deposit_amount "DECIMAL(12,2) NOT NULL"
        VARCHAR lease_status "UPCOMING | ACTIVE | EXPIRED | TERMINATED"
    }

    MAINTENANCE_REQUESTS {
        BIGINT request_id PK "AUTO_INCREMENT"
        BIGINT unit_id FK "NOT NULL"
        BIGINT tenant_id FK "NOT NULL"
        DATE request_date "NOT NULL"
        VARCHAR issue_category "NOT NULL"
        VARCHAR description "NOT NULL"
        VARCHAR priority "LOW | MEDIUM | HIGH"
        VARCHAR status "OPEN | ASSIGNED | IN_PROGRESS | RESOLVED"
        VARCHAR resolution_notes "NULL allowed until RESOLVED"
    }
```

## Relationships
- **Properties to Rental Units:** One-to-Many (optional on unit side: a newly added property may have 0 units).
- **Rental Units to Leases:** One-to-Many (optional: a new unit may have 0 leases).
- **Tenants to Leases:** One-to-Many (optional: a newly registered tenant may have 0 leases).
- **Rental Units to Maintenance Requests:** One-to-Many (optional: a unit may have 0 requests).
- **Tenants to Maintenance Requests:** One-to-Many (optional: a tenant may have 0 requests).
