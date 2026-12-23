package com.rental.controller;

import com.rental.dto.*;
import com.rental.entity.MaintenancePriority;
import com.rental.entity.MaintenanceStatus;
import com.rental.service.MaintenanceRequestService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/maintenance-requests")
public class MaintenanceRequestController {

    private final MaintenanceRequestService maintenanceService;

    public MaintenanceRequestController(MaintenanceRequestService maintenanceService) {
        this.maintenanceService = maintenanceService;
    }

    @GetMapping
    public PageResponse<MaintenanceResponse> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) MaintenanceStatus status,
            @RequestParam(required = false) MaintenancePriority priority,
            @RequestParam(required = false) Long unitId,
            @RequestParam(required = false) Long tenantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "requestDate") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return maintenanceService.findAll(search, status, priority, unitId, tenantId, pageable);
    }

    @GetMapping("/{id}")
    public MaintenanceResponse getById(@PathVariable Long id) {
        return maintenanceService.findById(id);
    }

    @PostMapping
    public ResponseEntity<MaintenanceResponse> create(@Valid @RequestBody MaintenanceRequestDto request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(maintenanceService.create(request));
    }

    @PutMapping("/{id}")
    public MaintenanceResponse update(@PathVariable Long id, @Valid @RequestBody MaintenanceRequestDto request) {
        return maintenanceService.update(id, request);
    }

    @PutMapping("/{id}/status")
    public MaintenanceResponse updateStatus(@PathVariable Long id, @Valid @RequestBody MaintenanceStatusUpdateRequest request) {
        return maintenanceService.updateStatus(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        maintenanceService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
