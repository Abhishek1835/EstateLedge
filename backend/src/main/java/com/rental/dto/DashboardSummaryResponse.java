package com.rental.dto;

import java.util.List;

public class DashboardSummaryResponse {
    private long totalUnits;
    private long occupiedUnits;
    private long vacantUnits;
    private long inactiveUnits;
    private long activeLeases;
    private long openMaintenanceRequests;
    private List<LeaseResponse> expiringLeases;
    private List<RentalUnitResponse> vacantUnitList;
    private List<MaintenanceResponse> overdueRequests;

    public long getTotalUnits() { return totalUnits; }
    public void setTotalUnits(long totalUnits) { this.totalUnits = totalUnits; }

    public long getOccupiedUnits() { return occupiedUnits; }
    public void setOccupiedUnits(long occupiedUnits) { this.occupiedUnits = occupiedUnits; }

    public long getVacantUnits() { return vacantUnits; }
    public void setVacantUnits(long vacantUnits) { this.vacantUnits = vacantUnits; }

    public long getInactiveUnits() { return inactiveUnits; }
    public void setInactiveUnits(long inactiveUnits) { this.inactiveUnits = inactiveUnits; }

    public long getActiveLeases() { return activeLeases; }
    public void setActiveLeases(long activeLeases) { this.activeLeases = activeLeases; }

    public long getOpenMaintenanceRequests() { return openMaintenanceRequests; }
    public void setOpenMaintenanceRequests(long openMaintenanceRequests) { this.openMaintenanceRequests = openMaintenanceRequests; }

    public List<LeaseResponse> getExpiringLeases() { return expiringLeases; }
    public void setExpiringLeases(List<LeaseResponse> expiringLeases) { this.expiringLeases = expiringLeases; }

    public List<RentalUnitResponse> getVacantUnitList() { return vacantUnitList; }
    public void setVacantUnitList(List<RentalUnitResponse> vacantUnitList) { this.vacantUnitList = vacantUnitList; }

    public List<MaintenanceResponse> getOverdueRequests() { return overdueRequests; }
    public void setOverdueRequests(List<MaintenanceResponse> overdueRequests) { this.overdueRequests = overdueRequests; }
}
