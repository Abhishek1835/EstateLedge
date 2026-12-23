package com.rental.controller;

import com.rental.dto.*;
import com.rental.service.LeaseService;
import com.rental.service.MaintenanceRequestService;
import com.rental.service.TenantService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tenants")
public class TenantController {

    private final TenantService tenantService;
    private final LeaseService leaseService;
    private final MaintenanceRequestService maintenanceService;

    public TenantController(TenantService tenantService,
                            LeaseService leaseService,
                            MaintenanceRequestService maintenanceService) {
        this.tenantService = tenantService;
        this.leaseService = leaseService;
        this.maintenanceService = maintenanceService;
    }

    @GetMapping
    public PageResponse<TenantResponse> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "fullName") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return tenantService.findAll(search, pageable);
    }

    @GetMapping("/{id}")
    public TenantResponse getById(@PathVariable Long id) {
        return tenantService.findById(id);
    }

    @GetMapping("/{id}/leases")
    public List<LeaseResponse> getTenantLeases(@PathVariable Long id) {
        return leaseService.findByTenant(id);
    }

    @GetMapping("/{id}/maintenance-requests")
    public List<MaintenanceResponse> getTenantRequests(@PathVariable Long id) {
        return maintenanceService.findByTenant(id);
    }

    @PostMapping
    public ResponseEntity<TenantResponse> create(@Valid @RequestBody TenantRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tenantService.create(request));
    }

    @PutMapping("/{id}")
    public TenantResponse update(@PathVariable Long id, @Valid @RequestBody TenantRequest request) {
        return tenantService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        tenantService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
