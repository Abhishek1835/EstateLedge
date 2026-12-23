package com.rental.service;

import com.rental.dto.PageResponse;
import com.rental.dto.TenantRequest;
import com.rental.dto.TenantResponse;
import com.rental.entity.Tenant;
import com.rental.exception.BusinessConflictException;
import com.rental.exception.ResourceNotFoundException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.MaintenanceRequestRepository;
import com.rental.repository.TenantRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TenantService {

    private final TenantRepository tenantRepository;
    private final LeaseRepository leaseRepository;
    private final MaintenanceRequestRepository maintenanceRepository;

    public TenantService(TenantRepository tenantRepository,
                         LeaseRepository leaseRepository,
                         MaintenanceRequestRepository maintenanceRepository) {
        this.tenantRepository = tenantRepository;
        this.leaseRepository = leaseRepository;
        this.maintenanceRepository = maintenanceRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<TenantResponse> findAll(String search, Pageable pageable) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<Tenant> page = tenantRepository.searchTenants(normalizedSearch, pageable);
        List<TenantResponse> content = page.getContent().stream().map(this::toResponse).toList();
        return PageResponse.from(page, content);
    }

    @Transactional(readOnly = true)
    public TenantResponse findById(Long tenantId) {
        return toResponse(getEntity(tenantId));
    }

    @Transactional
    public TenantResponse create(TenantRequest request) {
        String code = request.getTenantCode().trim().toUpperCase();
        String email = request.getEmail().trim().toLowerCase();

        if (tenantRepository.existsByTenantCodeIgnoreCase(code)) {
            throw new BusinessConflictException("Tenant code '" + code + "' already exists.");
        }
        if (tenantRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessConflictException("Email '" + email + "' is already registered to another tenant.");
        }

        Tenant tenant = new Tenant();
        applyRequest(tenant, request, code, email);
        return toResponse(tenantRepository.save(tenant));
    }

    @Transactional
    public TenantResponse update(Long tenantId, TenantRequest request) {
        Tenant tenant = getEntity(tenantId);
        String code = request.getTenantCode().trim().toUpperCase();
        String email = request.getEmail().trim().toLowerCase();

        if (tenantRepository.existsByTenantCodeIgnoreCaseAndTenantIdNot(code, tenantId)) {
            throw new BusinessConflictException("Tenant code '" + code + "' already exists.");
        }
        if (tenantRepository.existsByEmailIgnoreCaseAndTenantIdNot(email, tenantId)) {
            throw new BusinessConflictException("Email '" + email + "' is already registered to another tenant.");
        }

        applyRequest(tenant, request, code, email);
        return toResponse(tenantRepository.save(tenant));
    }

    @Transactional
    public void delete(Long tenantId) {
        Tenant tenant = getEntity(tenantId);
        if (leaseRepository.existsByTenantTenantId(tenantId)) {
            throw new BusinessConflictException(
                    "Cannot delete tenant '" + tenant.getFullName() + "' because they have lease history.");
        }
        if (maintenanceRepository.existsByTenantTenantId(tenantId)) {
            throw new BusinessConflictException(
                    "Cannot delete tenant '" + tenant.getFullName() + "' because they have maintenance history.");
        }
        tenantRepository.delete(tenant);
    }

    public Tenant getEntity(Long tenantId) {
        return tenantRepository.findById(tenantId)
                .orElseThrow(() -> new ResourceNotFoundException("Tenant not found with id " + tenantId + "."));
    }

    private void applyRequest(Tenant tenant, TenantRequest request, String code, String email) {
        tenant.setTenantCode(code);
        tenant.setFullName(request.getFullName().trim());
        tenant.setPhone(request.getPhone().trim());
        tenant.setEmail(email);
        tenant.setCurrentAddress(request.getCurrentAddress().trim());
    }

    private TenantResponse toResponse(Tenant t) {
        TenantResponse res = new TenantResponse();
        res.setTenantId(t.getTenantId());
        res.setTenantCode(t.getTenantCode());
        res.setFullName(t.getFullName());
        res.setPhone(t.getPhone());
        res.setEmail(t.getEmail());
        res.setCurrentAddress(t.getCurrentAddress());
        return res;
    }
}
