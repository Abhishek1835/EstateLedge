package com.rental.controller;

import com.rental.dto.*;
import com.rental.entity.LeaseStatus;
import com.rental.service.LeaseService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leases")
public class LeaseController {

    private final LeaseService leaseService;

    public LeaseController(LeaseService leaseService) {
        this.leaseService = leaseService;
    }

    @GetMapping
    public PageResponse<LeaseResponse> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) LeaseStatus status,
            @RequestParam(required = false) Long unitId,
            @RequestParam(required = false) Long tenantId,
            @RequestParam(required = false) Integer expiringDays,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "endDate") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return leaseService.findAll(search, status, unitId, tenantId, expiringDays, pageable);
    }

    @GetMapping("/{id}")
    public LeaseResponse getById(@PathVariable Long id) {
        return leaseService.findById(id);
    }

    @PostMapping
    public ResponseEntity<LeaseResponse> create(@Valid @RequestBody LeaseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(leaseService.create(request));
    }

    @PutMapping("/{id}")
    public LeaseResponse update(@PathVariable Long id, @Valid @RequestBody LeaseRequest request) {
        return leaseService.update(id, request);
    }

    @PostMapping("/{id}/renew")
    public ResponseEntity<LeaseResponse> renew(@PathVariable Long id, @Valid @RequestBody LeaseRenewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(leaseService.renew(id, request));
    }

    @PostMapping("/{id}/terminate")
    public LeaseResponse terminate(@PathVariable Long id, @Valid @RequestBody LeaseTerminateRequest request) {
        return leaseService.terminate(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        leaseService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
