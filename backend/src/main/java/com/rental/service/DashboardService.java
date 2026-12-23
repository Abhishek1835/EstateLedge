package com.rental.service;

import com.rental.dto.DashboardSummaryResponse;
import com.rental.entity.LeaseStatus;
import com.rental.entity.MaintenanceStatus;
import com.rental.entity.UnitStatus;
import com.rental.repository.LeaseRepository;
import com.rental.repository.MaintenanceRequestRepository;
import com.rental.repository.RentalUnitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class DashboardService {

    private final RentalUnitRepository unitRepository;
    private final LeaseRepository leaseRepository;
    private final MaintenanceRequestRepository maintenanceRepository;
    private final RentalUnitService unitService;
    private final LeaseService leaseService;
    private final MaintenanceRequestService maintenanceService;

    public DashboardService(RentalUnitRepository unitRepository,
                            LeaseRepository leaseRepository,
                            MaintenanceRequestRepository maintenanceRepository,
                            RentalUnitService unitService,
                            LeaseService leaseService,
                            MaintenanceRequestService maintenanceService) {
        this.unitRepository = unitRepository;
        this.leaseRepository = leaseRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.unitService = unitService;
        this.leaseService = leaseService;
        this.maintenanceService = maintenanceService;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        LocalDate today = LocalDate.now();
        LocalDate expiringCutoff = today.plusDays(60);
        LocalDate overdueCutoff = today.minusDays(7);

        DashboardSummaryResponse summary = new DashboardSummaryResponse();
        summary.setTotalUnits(unitRepository.count());
        summary.setOccupiedUnits(unitRepository.countByUnitStatus(UnitStatus.OCCUPIED));
        summary.setVacantUnits(unitRepository.countByUnitStatus(UnitStatus.VACANT));
        summary.setInactiveUnits(unitRepository.countByUnitStatus(UnitStatus.INACTIVE));
        summary.setActiveLeases(leaseRepository.countByLeaseStatus(LeaseStatus.ACTIVE));
        summary.setOpenMaintenanceRequests(maintenanceRepository.countByStatusNot(MaintenanceStatus.RESOLVED));

        summary.setExpiringLeases(
                leaseRepository.findExpiringLeases(today, expiringCutoff)
                        .stream().map(leaseService::toResponse).toList());

        summary.setVacantUnitList(
                unitRepository.findVacantUnitsWithProperty()
                        .stream().map(unitService::toResponse).toList());

        summary.setOverdueRequests(
                maintenanceRepository.findUnresolvedOlderThan(overdueCutoff)
                        .stream().map(maintenanceService::toResponse).toList());

        return summary;
    }
}
