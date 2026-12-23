package com.rental.service;

import com.rental.dto.*;
import com.rental.entity.*;
import com.rental.exception.BadRequestException;
import com.rental.exception.BusinessConflictException;
import com.rental.exception.ResourceNotFoundException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.MaintenanceRequestRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class MaintenanceRequestService {

    private final MaintenanceRequestRepository maintenanceRepository;
    private final RentalUnitService unitService;
    private final TenantService tenantService;
    private final LeaseRepository leaseRepository;

    public MaintenanceRequestService(MaintenanceRequestRepository maintenanceRepository,
                                     RentalUnitService unitService,
                                     TenantService tenantService,
                                     LeaseRepository leaseRepository) {
        this.maintenanceRepository = maintenanceRepository;
        this.unitService = unitService;
        this.tenantService = tenantService;
        this.leaseRepository = leaseRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<MaintenanceResponse> findAll(String search, MaintenanceStatus status,
                                                     MaintenancePriority priority, Long unitId,
                                                     Long tenantId, Pageable pageable) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<MaintenanceRequest> page = maintenanceRepository.searchRequests(
                normalizedSearch, status, priority, unitId, tenantId, pageable);
        List<MaintenanceResponse> content = page.getContent().stream().map(this::toResponse).toList();
        return PageResponse.from(page, content);
    }

    @Transactional(readOnly = true)
    public MaintenanceResponse findById(Long requestId) {
        return toResponse(getEntity(requestId));
    }

    @Transactional(readOnly = true)
    public List<MaintenanceResponse> findByTenant(Long tenantId) {
        return maintenanceRepository.findByTenantIdWithDetails(tenantId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<MaintenanceResponse> findByUnit(Long unitId) {
        return maintenanceRepository.findByUnitIdWithDetails(unitId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public MaintenanceResponse create(MaintenanceRequestDto dto) {
        RentalUnit unit = unitService.getEntity(dto.getUnitId());
        Tenant tenant = tenantService.getEntity(dto.getTenantId());

        boolean hasActiveLease = leaseRepository.hasActiveLeaseForUnitAndTenant(
                unit.getUnitId(), tenant.getTenantId(), LocalDate.now());
        if (!hasActiveLease) {
            throw new BusinessConflictException(
                    "Maintenance request can only be logged if the tenant has an ACTIVE lease on the selected unit.");
        }

        MaintenanceRequest request = new MaintenanceRequest();
        request.setUnit(unit);
        request.setTenant(tenant);
        request.setRequestDate(dto.getRequestDate());
        request.setIssueCategory(dto.getIssueCategory().trim());
        request.setDescription(dto.getDescription().trim());
        request.setPriority(dto.getPriority());
        request.setStatus(MaintenanceStatus.OPEN);
        request.setResolutionNotes(null);

        return toResponse(maintenanceRepository.save(request));
    }

    @Transactional
    public MaintenanceResponse update(Long requestId, MaintenanceRequestDto dto) {
        MaintenanceRequest request = getEntity(requestId);
        if (request.getStatus() == MaintenanceStatus.RESOLVED) {
            throw new BusinessConflictException("Resolved maintenance requests cannot be modified.");
        }

        RentalUnit unit = unitService.getEntity(dto.getUnitId());
        Tenant tenant = tenantService.getEntity(dto.getTenantId());

        boolean hasActiveLease = leaseRepository.hasActiveLeaseForUnitAndTenant(
                unit.getUnitId(), tenant.getTenantId(), LocalDate.now());
        if (!hasActiveLease) {
            throw new BusinessConflictException(
                    "Maintenance request requires an ACTIVE lease for this tenant on the selected unit.");
        }

        request.setUnit(unit);
        request.setTenant(tenant);
        request.setRequestDate(dto.getRequestDate());
        request.setIssueCategory(dto.getIssueCategory().trim());
        request.setDescription(dto.getDescription().trim());
        request.setPriority(dto.getPriority());

        return toResponse(maintenanceRepository.save(request));
    }

    @Transactional
    public MaintenanceResponse updateStatus(Long requestId, MaintenanceStatusUpdateRequest dto) {
        MaintenanceRequest request = getEntity(requestId);
        MaintenanceStatus current = request.getStatus();
        MaintenanceStatus next = dto.getStatus();

        if (!current.canTransitionTo(next)) {
            throw new BusinessConflictException(
                    "Invalid status transition from " + current + " to " + next
                            + ". Allowed workflow is OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED (one step forward only).");
        }

        if (next == MaintenanceStatus.RESOLVED) {
            if (dto.getResolutionNotes() == null || dto.getResolutionNotes().trim().isEmpty()) {
                throw new BadRequestException("Resolution notes are required when marking a request as RESOLVED.");
            }
            request.setResolutionNotes(dto.getResolutionNotes().trim());
        } else if (dto.getResolutionNotes() != null && !dto.getResolutionNotes().isBlank()) {
            request.setResolutionNotes(dto.getResolutionNotes().trim());
        }

        request.setStatus(next);
        return toResponse(maintenanceRepository.save(request));
    }

    @Transactional
    public void delete(Long requestId) {
        MaintenanceRequest request = getEntity(requestId);
        if (request.getStatus() != MaintenanceStatus.OPEN) {
            throw new BusinessConflictException(
                    "Only maintenance requests in OPEN status can be deleted (current status: " + request.getStatus() + ").");
        }
        maintenanceRepository.delete(request);
    }

    public MaintenanceRequest getEntity(Long requestId) {
        return maintenanceRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request not found with id " + requestId + "."));
    }

    public MaintenanceResponse toResponse(MaintenanceRequest m) {
        MaintenanceResponse res = new MaintenanceResponse();
        res.setRequestId(m.getRequestId());
        res.setUnitId(m.getUnit().getUnitId());
        res.setUnitNumber(m.getUnit().getUnitNumber());
        res.setPropertyId(m.getUnit().getProperty().getPropertyId());
        res.setPropertyName(m.getUnit().getProperty().getPropertyName());
        res.setTenantId(m.getTenant().getTenantId());
        res.setTenantName(m.getTenant().getFullName());
        res.setRequestDate(m.getRequestDate());
        res.setIssueCategory(m.getIssueCategory());
        res.setDescription(m.getDescription());
        res.setPriority(m.getPriority());
        res.setStatus(m.getStatus());
        res.setResolutionNotes(m.getResolutionNotes());
        long daysOpen = ChronoUnit.DAYS.between(m.getRequestDate(), LocalDate.now());
        res.setDaysOpen(Math.max(daysOpen, 0L));
        return res;
    }
}
