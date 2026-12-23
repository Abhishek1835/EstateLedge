package com.rental.entity;

public enum MaintenanceStatus {
    OPEN,
    ASSIGNED,
    IN_PROGRESS,
    RESOLVED;

    public boolean canTransitionTo(MaintenanceStatus next) {
        return next != null && next.ordinal() == this.ordinal() + 1;
    }
}
