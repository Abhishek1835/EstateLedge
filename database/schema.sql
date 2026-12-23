-- Property Rental and Lease Administration System
-- MySQL 8+ (InnoDB)
-- Exactly five tables, no cascading deletes.

CREATE DATABASE IF NOT EXISTS property_rental_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE property_rental_db;

CREATE TABLE IF NOT EXISTS properties (
    property_id   BIGINT         NOT NULL AUTO_INCREMENT,
    property_code VARCHAR(30)    NOT NULL,
    property_name VARCHAR(150)   NOT NULL,
    property_type VARCHAR(50)    NOT NULL,
    address       VARCHAR(255)   NOT NULL,
    city          VARCHAR(100)   NOT NULL,
    manager_name  VARCHAR(120)   NOT NULL,
    active        TINYINT(1)     NOT NULL DEFAULT 1,
    CONSTRAINT pk_properties PRIMARY KEY (property_id),
    CONSTRAINT uk_properties_code UNIQUE (property_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rental_units (
    unit_id       BIGINT         NOT NULL AUTO_INCREMENT,
    property_id   BIGINT         NOT NULL,
    unit_number   VARCHAR(30)    NOT NULL,
    floor         INT            NOT NULL,
    bedrooms      INT            NOT NULL,
    monthly_rent  DECIMAL(12,2)  NOT NULL,
    unit_status   VARCHAR(20)    NOT NULL,
    CONSTRAINT pk_rental_units PRIMARY KEY (unit_id),
    CONSTRAINT uk_rental_units_property_unit UNIQUE (property_id, unit_number),
    CONSTRAINT fk_rental_units_property FOREIGN KEY (property_id)
        REFERENCES properties (property_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT chk_rental_units_rent CHECK (monthly_rent > 0),
    CONSTRAINT chk_rental_units_bedrooms CHECK (bedrooms >= 0),
    CONSTRAINT chk_rental_units_status CHECK (unit_status IN ('VACANT', 'OCCUPIED', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tenants (
    tenant_id       BIGINT         NOT NULL AUTO_INCREMENT,
    tenant_code     VARCHAR(30)    NOT NULL,
    full_name       VARCHAR(150)   NOT NULL,
    phone           VARCHAR(20)    NOT NULL,
    email           VARCHAR(150)   NOT NULL,
    current_address VARCHAR(255)   NOT NULL,
    CONSTRAINT pk_tenants PRIMARY KEY (tenant_id),
    CONSTRAINT uk_tenants_code UNIQUE (tenant_code),
    CONSTRAINT uk_tenants_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS leases (
    lease_id       BIGINT         NOT NULL AUTO_INCREMENT,
    lease_number   VARCHAR(40)    NOT NULL,
    unit_id        BIGINT         NOT NULL,
    tenant_id      BIGINT         NOT NULL,
    start_date     DATE           NOT NULL,
    end_date       DATE           NOT NULL,
    monthly_rent   DECIMAL(12,2)  NOT NULL,
    deposit_amount DECIMAL(12,2)  NOT NULL,
    lease_status   VARCHAR(20)    NOT NULL,
    CONSTRAINT pk_leases PRIMARY KEY (lease_id),
    CONSTRAINT uk_leases_number UNIQUE (lease_number),
    CONSTRAINT fk_leases_unit FOREIGN KEY (unit_id)
        REFERENCES rental_units (unit_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_leases_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT chk_leases_dates CHECK (end_date > start_date),
    CONSTRAINT chk_leases_rent CHECK (monthly_rent > 0),
    CONSTRAINT chk_leases_deposit CHECK (deposit_amount >= 0),
    CONSTRAINT chk_leases_status CHECK (lease_status IN ('UPCOMING', 'ACTIVE', 'EXPIRED', 'TERMINATED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS maintenance_requests (
    request_id       BIGINT         NOT NULL AUTO_INCREMENT,
    unit_id          BIGINT         NOT NULL,
    tenant_id        BIGINT         NOT NULL,
    request_date     DATE           NOT NULL,
    issue_category   VARCHAR(80)    NOT NULL,
    description      VARCHAR(1000)  NOT NULL,
    priority         VARCHAR(20)    NOT NULL,
    status           VARCHAR(20)    NOT NULL,
    resolution_notes VARCHAR(1000)  NULL,
    CONSTRAINT pk_maintenance_requests PRIMARY KEY (request_id),
    CONSTRAINT fk_maintenance_unit FOREIGN KEY (unit_id)
        REFERENCES rental_units (unit_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_maintenance_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT chk_maintenance_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    CONSTRAINT chk_maintenance_status CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
