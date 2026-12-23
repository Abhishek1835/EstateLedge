package com.rental.service;

import com.rental.dto.*;
import com.rental.entity.*;
import com.rental.exception.BadRequestException;
import com.rental.exception.BusinessConflictException;
import com.rental.exception.ResourceNotFoundException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.RentalUnitRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class LeaseService {

    private final LeaseRepository leaseRepository;
    private final RentalUnitRepository unitRepository;
    private final TenantService tenantService;
    private final StatusRecalculationService recalculationService;

    public LeaseService(LeaseRepository leaseRepository,
                        RentalUnitRepository unitRepository,
                        TenantService tenantService,
                        StatusRecalculationService recalculationService) {
        this.leaseRepository = leaseRepository;
        this.unitRepository = unitRepository;
        this.tenantService = tenantService;
        this.recalculationService = recalculationService;
    }

    @Transactional(readOnly = true)
    public PageResponse<LeaseResponse> findAll(String search, LeaseStatus status, Long unitId,
                                               Long tenantId, Integer expiringDays, Pageable pageable) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        LocalDate today = LocalDate.now();
        LocalDate expiringBefore = (expiringDays != null && expiringDays > 0)
                ? today.plusDays(expiringDays)
                : null;
        Page<Lease> page = leaseRepository.searchLeases(
                normalizedSearch, status, unitId, tenantId, today, expiringBefore, pageable);
        List<LeaseResponse> content = page.getContent().stream().map(this::toResponse).toList();
        return PageResponse.from(page, content);
    }

    @Transactional(readOnly = true)
    public LeaseResponse findById(Long leaseId) {
        return toResponse(getEntity(leaseId));
    }

    @Transactional(readOnly = true)
    public List<LeaseResponse> findByUnit(Long unitId) {
        return leaseRepository.findByUnitIdWithDetails(unitId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<LeaseResponse> findByTenant(Long tenantId) {
        return leaseRepository.findByTenantIdWithDetails(tenantId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public LeaseResponse create(LeaseRequest request) {
        validateDatesAndMoney(request.getStartDate(), request.getEndDate(),
                request.getMonthlyRent(), request.getDepositAmount());

        String leaseNumber = request.getLeaseNumber().trim().toUpperCase();
        if (leaseRepository.existsByLeaseNumberIgnoreCase(leaseNumber)) {
            throw new BusinessConflictException("Lease number '" + leaseNumber + "' already exists.");
        }

        // Lock unit row so two concurrent requests cannot pass the overlap check together
        RentalUnit unit = lockUnit(request.getUnitId());
        ensureUnitAndPropertyActive(unit);

        if (leaseRepository.existsOverlappingLease(unit.getUnitId(), request.getStartDate(), request.getEndDate(), null)) {
            throw new BusinessConflictException(
                    "Lease dates overlap with an existing non-terminated lease for unit " + unit.getUnitNumber() + ".");
        }

        Tenant tenant = tenantService.getEntity(request.getTenantId());
        LocalDate today = LocalDate.now();

        Lease lease = new Lease();
        lease.setLeaseNumber(leaseNumber);
        lease.setUnit(unit);
        lease.setTenant(tenant);
        lease.setStartDate(request.getStartDate());
        lease.setEndDate(request.getEndDate());
        lease.setMonthlyRent(request.getMonthlyRent());
        lease.setDepositAmount(request.getDepositAmount());
        lease.setLeaseStatus(recalculationService.computeLeaseStatus(request.getStartDate(), request.getEndDate(), today));

        Lease saved = leaseRepository.saveAndFlush(lease);
        recalculationService.recalculateUnitStatus(unit, today);
        return toResponse(saved);
    }

    @Transactional
    public LeaseResponse update(Long leaseId, LeaseRequest request) {
        validateDatesAndMoney(request.getStartDate(), request.getEndDate(),
                request.getMonthlyRent(), request.getDepositAmount());

        Lease lease = getEntity(leaseId);
        if (lease.getLeaseStatus() == LeaseStatus.TERMINATED) {
            throw new BusinessConflictException("A terminated lease cannot be edited.");
        }

        String leaseNumber = request.getLeaseNumber().trim().toUpperCase();
        if (leaseRepository.existsByLeaseNumberIgnoreCaseAndLeaseIdNot(leaseNumber, leaseId)) {
            throw new BusinessConflictException("Lease number '" + leaseNumber + "' already exists.");
        }

        RentalUnit oldUnit = lease.getUnit();
        RentalUnit newUnit = lockUnit(request.getUnitId());
        ensureUnitAndPropertyActive(newUnit);

        if (leaseRepository.existsOverlappingLease(newUnit.getUnitId(), request.getStartDate(), request.getEndDate(), leaseId)) {
            throw new BusinessConflictException(
                    "Lease dates overlap with an existing non-terminated lease for unit " + newUnit.getUnitNumber() + ".");
        }

        Tenant tenant = tenantService.getEntity(request.getTenantId());
        LocalDate today = LocalDate.now();

        lease.setLeaseNumber(leaseNumber);
        lease.setUnit(newUnit);
        lease.setTenant(tenant);
        lease.setStartDate(request.getStartDate());
        lease.setEndDate(request.getEndDate());
        lease.setMonthlyRent(request.getMonthlyRent());
        lease.setDepositAmount(request.getDepositAmount());
        lease.setLeaseStatus(recalculationService.computeLeaseStatus(request.getStartDate(), request.getEndDate(), today));

        Lease saved = leaseRepository.saveAndFlush(lease);
        recalculationService.recalculateUnitStatus(newUnit, today);
        if (!oldUnit.getUnitId().equals(newUnit.getUnitId())) {
            recalculationService.recalculateUnitStatus(oldUnit, today);
        }
        return toResponse(saved);
    }

    @Transactional
    public LeaseResponse renew(Long leaseId, LeaseRenewRequest request) {
        Lease oldLease = getEntity(leaseId);
        if (oldLease.getLeaseStatus() == LeaseStatus.TERMINATED) {
            throw new BusinessConflictException("Cannot renew a terminated lease.");
        }

        LocalDate newStartDate = oldLease.getEndDate().plusDays(1);
        validateDatesAndMoney(newStartDate, request.getEndDate(),
                request.getMonthlyRent(), request.getDepositAmount());

        String leaseNumber = request.getLeaseNumber().trim().toUpperCase();
        if (leaseRepository.existsByLeaseNumberIgnoreCase(leaseNumber)) {
            throw new BusinessConflictException("Lease number '" + leaseNumber + "' already exists.");
        }

        RentalUnit unit = lockUnit(oldLease.getUnit().getUnitId());
        ensureUnitAndPropertyActive(unit);

        if (leaseRepository.existsOverlappingLease(unit.getUnitId(), newStartDate, request.getEndDate(), null)) {
            throw new BusinessConflictException(
                    "Renewal dates overlap with an existing non-terminated lease for unit " + unit.getUnitNumber() + ".");
        }

        LocalDate today = LocalDate.now();
        Lease renewed = new Lease();
        renewed.setLeaseNumber(leaseNumber);
        renewed.setUnit(unit);
        renewed.setTenant(oldLease.getTenant());
        renewed.setStartDate(newStartDate);
        renewed.setEndDate(request.getEndDate());
        renewed.setMonthlyRent(request.getMonthlyRent());
        renewed.setDepositAmount(request.getDepositAmount());
        renewed.setLeaseStatus(recalculationService.computeLeaseStatus(newStartDate, request.getEndDate(), today));

        Lease saved = leaseRepository.saveAndFlush(renewed);
        recalculationService.recalculateUnitStatus(unit, today);
        return toResponse(saved);
    }

    @Transactional
    public LeaseResponse terminate(Long leaseId, LeaseTerminateRequest request) {
        Lease lease = getEntity(leaseId);
        if (lease.getLeaseStatus() == LeaseStatus.TERMINATED) {
            throw new BusinessConflictException("This lease is already terminated.");
        }
        if (lease.getLeaseStatus() == LeaseStatus.EXPIRED) {
            throw new BusinessConflictException("An expired lease cannot be terminated.");
        }

        LocalDate terminationDate = request.getTerminationDate();
        if (!terminationDate.isAfter(lease.getStartDate())) {
            throw new BadRequestException("Termination date must be after the lease start date.");
        }
        if (terminationDate.isAfter(lease.getEndDate())) {
            throw new BadRequestException("Termination date cannot be after the current lease end date.");
        }

        RentalUnit unit = lockUnit(lease.getUnit().getUnitId());
        lease.setEndDate(terminationDate);
        lease.setLeaseStatus(LeaseStatus.TERMINATED);

        Lease saved = leaseRepository.saveAndFlush(lease);
        recalculationService.recalculateUnitStatus(unit, LocalDate.now());
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long leaseId) {
        Lease lease = getEntity(leaseId);
        LocalDate today = LocalDate.now();
        if (!lease.getStartDate().isAfter(today)) {
            throw new BusinessConflictException(
                    "Only leases that have not started yet can be deleted. Terminate this lease instead.");
        }
        RentalUnit unit = lockUnit(lease.getUnit().getUnitId());
        leaseRepository.delete(lease);
        leaseRepository.flush();
        recalculationService.recalculateUnitStatus(unit, today);
    }

    public Lease getEntity(Long leaseId) {
        return leaseRepository.findById(leaseId)
                .orElseThrow(() -> new ResourceNotFoundException("Lease not found with id " + leaseId + "."));
    }

    private RentalUnit lockUnit(Long unitId) {
        return unitRepository.findByIdForUpdate(unitId)
                .orElseThrow(() -> new ResourceNotFoundException("Rental unit not found with id " + unitId + "."));
    }

    private void ensureUnitAndPropertyActive(RentalUnit unit) {
        if (Boolean.FALSE.equals(unit.getProperty().getActive())) {
            throw new BusinessConflictException(
                    "Cannot create or update a lease for an inactive property (" + unit.getProperty().getPropertyName() + ").");
        }
        if (unit.getUnitStatus() == UnitStatus.INACTIVE) {
            throw new BusinessConflictException(
                    "Cannot create or update a lease for an INACTIVE unit (" + unit.getUnitNumber() + ").");
        }
    }

    private void validateDatesAndMoney(LocalDate startDate, LocalDate endDate,
                                       BigDecimal monthlyRent, BigDecimal depositAmount) {
        if (startDate == null || endDate == null || !endDate.isAfter(startDate)) {
            throw new BadRequestException("End date must be after start date.");
        }
        if (monthlyRent == null || monthlyRent.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Monthly rent must be greater than 0.");
        }
        if (depositAmount == null || depositAmount.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Deposit amount must be 0 or more.");
        }
    }

    public LeaseResponse toResponse(Lease l) {
        LeaseResponse res = new LeaseResponse();
        res.setLeaseId(l.getLeaseId());
        res.setLeaseNumber(l.getLeaseNumber());
        res.setUnitId(l.getUnit().getUnitId());
        res.setUnitNumber(l.getUnit().getUnitNumber());
        res.setPropertyId(l.getUnit().getProperty().getPropertyId());
        res.setPropertyName(l.getUnit().getProperty().getPropertyName());
        res.setTenantId(l.getTenant().getTenantId());
        res.setTenantName(l.getTenant().getFullName());
        res.setTenantCode(l.getTenant().getTenantCode());
        res.setStartDate(l.getStartDate());
        res.setEndDate(l.getEndDate());
        res.setMonthlyRent(l.getMonthlyRent());
        res.setDepositAmount(l.getDepositAmount());
        res.setLeaseStatus(l.getLeaseStatus());
        long remaining = ChronoUnit.DAYS.between(LocalDate.now(), l.getEndDate());
        res.setDaysRemaining(remaining >= 0 ? remaining : 0L);
        return res;
    }
}
