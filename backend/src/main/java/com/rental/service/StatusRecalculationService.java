package com.rental.service;

import com.rental.entity.Lease;
import com.rental.entity.LeaseStatus;
import com.rental.entity.RentalUnit;
import com.rental.entity.UnitStatus;
import com.rental.repository.LeaseRepository;
import com.rental.repository.RentalUnitRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class StatusRecalculationService implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StatusRecalculationService.class);

    private final LeaseRepository leaseRepository;
    private final RentalUnitRepository unitRepository;

    public StatusRecalculationService(LeaseRepository leaseRepository, RentalUnitRepository unitRepository) {
        this.leaseRepository = leaseRepository;
        this.unitRepository = unitRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        log.info("Running startup recalculation of lease and unit statuses...");
        recalculateAll();
    }

    @Scheduled(cron = "0 5 0 * * *")
    public void scheduledDailyRecalculation() {
        log.info("Running daily scheduled recalculation of lease and unit statuses...");
        recalculateAll();
    }

    public LeaseStatus computeLeaseStatus(LocalDate startDate, LocalDate endDate, LocalDate today) {
        if (startDate.isAfter(today)) {
            return LeaseStatus.UPCOMING;
        }
        if (endDate.isBefore(today)) {
            return LeaseStatus.EXPIRED;
        }
        return LeaseStatus.ACTIVE;
    }

    @Transactional
    public void recalculateAll() {
        LocalDate today = LocalDate.now();
        List<Lease> leases = leaseRepository.findAll();
        for (Lease lease : leases) {
            if (lease.getLeaseStatus() != LeaseStatus.TERMINATED) {
                LeaseStatus computed = computeLeaseStatus(lease.getStartDate(), lease.getEndDate(), today);
                if (lease.getLeaseStatus() != computed) {
                    lease.setLeaseStatus(computed);
                    leaseRepository.save(lease);
                }
            }
        }

        List<RentalUnit> units = unitRepository.findAll();
        for (RentalUnit unit : units) {
            recalculateUnitStatus(unit, today);
        }
    }

    @Transactional
    public void recalculateUnitStatus(RentalUnit unit, LocalDate today) {
        if (unit.getUnitStatus() == UnitStatus.INACTIVE) {
            return;
        }
        boolean occupied = leaseRepository.existsActiveCoveringDate(unit.getUnitId(), today);
        UnitStatus desired = occupied ? UnitStatus.OCCUPIED : UnitStatus.VACANT;
        if (unit.getUnitStatus() != desired) {
            unit.setUnitStatus(desired);
            unitRepository.save(unit);
        }
    }
}
