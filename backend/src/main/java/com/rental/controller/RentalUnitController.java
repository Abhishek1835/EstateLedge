package com.rental.controller;

import com.rental.dto.*;
import com.rental.entity.UnitStatus;
import com.rental.service.LeaseService;
import com.rental.service.MaintenanceRequestService;
import com.rental.service.RentalUnitService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/units")
public class RentalUnitController {

    private final RentalUnitService unitService;
    private final LeaseService leaseService;
    private final MaintenanceRequestService maintenanceService;

    public RentalUnitController(RentalUnitService unitService,
                                LeaseService leaseService,
                                MaintenanceRequestService maintenanceService) {
        this.unitService = unitService;
        this.leaseService = leaseService;
        this.maintenanceService = maintenanceService;
    }

    @GetMapping
    public PageResponse<RentalUnitResponse> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long propertyId,
            @RequestParam(required = false) UnitStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "unitNumber") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return unitService.findAll(search, propertyId, status, pageable);
    }

    @GetMapping("/{id}")
    public RentalUnitResponse getById(@PathVariable Long id) {
        return unitService.findById(id);
    }

    @GetMapping("/{id}/leases")
    public List<LeaseResponse> getUnitLeases(@PathVariable Long id) {
        return leaseService.findByUnit(id);
    }

    @GetMapping("/{id}/maintenance-requests")
    public List<MaintenanceResponse> getUnitRequests(@PathVariable Long id) {
        return maintenanceService.findByUnit(id);
    }

    @PostMapping
    public ResponseEntity<RentalUnitResponse> create(@Valid @RequestBody RentalUnitRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(unitService.create(request));
    }

    @PutMapping("/{id}")
    public RentalUnitResponse update(@PathVariable Long id, @Valid @RequestBody RentalUnitRequest request) {
        return unitService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        unitService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
