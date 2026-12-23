package com.rental.controller;

import com.rental.dto.PageResponse;
import com.rental.dto.PropertyRequest;
import com.rental.dto.PropertyResponse;
import com.rental.dto.RentalUnitResponse;
import com.rental.service.PropertyService;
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
@RequestMapping("/api/properties")
public class PropertyController {

    private final PropertyService propertyService;
    private final RentalUnitService unitService;

    public PropertyController(PropertyService propertyService, RentalUnitService unitService) {
        this.propertyService = propertyService;
        this.unitService = unitService;
    }

    @GetMapping
    public PageResponse<PropertyResponse> getAll(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String city,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "propertyName") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return propertyService.findAll(search, active, city, pageable);
    }

    @GetMapping("/{id}")
    public PropertyResponse getById(@PathVariable Long id) {
        return propertyService.findById(id);
    }

    @GetMapping("/{id}/units")
    public List<RentalUnitResponse> getPropertyUnits(@PathVariable Long id) {
        return unitService.findByProperty(id);
    }

    @PostMapping
    public ResponseEntity<PropertyResponse> create(@Valid @RequestBody PropertyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(propertyService.create(request));
    }

    @PutMapping("/{id}")
    public PropertyResponse update(@PathVariable Long id, @Valid @RequestBody PropertyRequest request) {
        return propertyService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrDeactivate(@PathVariable Long id) {
        propertyService.deleteOrDeactivate(id);
        return ResponseEntity.noContent().build();
    }
}
