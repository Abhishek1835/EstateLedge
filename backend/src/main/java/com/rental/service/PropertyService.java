package com.rental.service;

import com.rental.dto.PageResponse;
import com.rental.dto.PropertyRequest;
import com.rental.dto.PropertyResponse;
import com.rental.entity.LeaseStatus;
import com.rental.entity.Property;
import com.rental.exception.BusinessConflictException;
import com.rental.exception.ResourceNotFoundException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.PropertyRepository;
import com.rental.repository.RentalUnitRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final RentalUnitRepository unitRepository;
    private final LeaseRepository leaseRepository;

    public PropertyService(PropertyRepository propertyRepository,
                           RentalUnitRepository unitRepository,
                           LeaseRepository leaseRepository) {
        this.propertyRepository = propertyRepository;
        this.unitRepository = unitRepository;
        this.leaseRepository = leaseRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<PropertyResponse> findAll(String search, Boolean active, String city, Pageable pageable) {
        String normalizedSearch = normalize(search);
        String normalizedCity = normalize(city);
        Page<Property> page = propertyRepository.searchProperties(normalizedSearch, active, normalizedCity, pageable);
        List<PropertyResponse> content = page.getContent().stream().map(this::toResponse).toList();
        return PageResponse.from(page, content);
    }

    @Transactional(readOnly = true)
    public PropertyResponse findById(Long propertyId) {
        return toResponse(getEntity(propertyId));
    }

    @Transactional
    public PropertyResponse create(PropertyRequest request) {
        String code = request.getPropertyCode().trim().toUpperCase();
        if (propertyRepository.existsByPropertyCodeIgnoreCase(code)) {
            throw new BusinessConflictException("Property code '" + code + "' already exists.");
        }
        Property property = new Property();
        applyRequest(property, request, code);
        property.setActive(request.getActive() != null ? request.getActive() : Boolean.TRUE);
        return toResponse(propertyRepository.save(property));
    }

    @Transactional
    public PropertyResponse update(Long propertyId, PropertyRequest request) {
        Property property = getEntity(propertyId);
        String code = request.getPropertyCode().trim().toUpperCase();
        if (propertyRepository.existsByPropertyCodeIgnoreCaseAndPropertyIdNot(code, propertyId)) {
            throw new BusinessConflictException("Property code '" + code + "' already exists.");
        }
        boolean requestedActive = request.getActive() != null ? request.getActive() : property.getActive();
        if (Boolean.TRUE.equals(property.getActive()) && !requestedActive) {
            ensureCanDeactivate(propertyId);
        }
        applyRequest(property, request, code);
        property.setActive(requestedActive);
        return toResponse(propertyRepository.save(property));
    }

    /**
     * Properties with units are deactivated, not deleted.
     * Deactivation is blocked while any unit has an ACTIVE or UPCOMING lease.
     */
    @Transactional
    public void deleteOrDeactivate(Long propertyId) {
        Property property = getEntity(propertyId);
        if (unitRepository.existsByPropertyPropertyId(propertyId)) {
            ensureCanDeactivate(propertyId);
            property.setActive(Boolean.FALSE);
            propertyRepository.save(property);
        } else {
            propertyRepository.delete(property);
        }
    }

    public Property getEntity(Long propertyId) {
        return propertyRepository.findById(propertyId)
                .orElseThrow(() -> new ResourceNotFoundException("Property not found with id " + propertyId + "."));
    }

    private void ensureCanDeactivate(Long propertyId) {
        boolean hasBlockingLeases = leaseRepository.existsByPropertyAndStatusIn(
                propertyId, List.of(LeaseStatus.ACTIVE, LeaseStatus.UPCOMING));
        if (hasBlockingLeases) {
            throw new BusinessConflictException(
                    "Cannot deactivate property while any unit has an ACTIVE or UPCOMING lease.");
        }
    }

    private void applyRequest(Property property, PropertyRequest request, String code) {
        property.setPropertyCode(code);
        property.setPropertyName(request.getPropertyName().trim());
        property.setPropertyType(request.getPropertyType().trim());
        property.setAddress(request.getAddress().trim());
        property.setCity(request.getCity().trim());
        property.setManagerName(request.getManagerName().trim());
    }

    private PropertyResponse toResponse(Property p) {
        PropertyResponse res = new PropertyResponse();
        res.setPropertyId(p.getPropertyId());
        res.setPropertyCode(p.getPropertyCode());
        res.setPropertyName(p.getPropertyName());
        res.setPropertyType(p.getPropertyType());
        res.setAddress(p.getAddress());
        res.setCity(p.getCity());
        res.setManagerName(p.getManagerName());
        res.setActive(p.getActive());
        res.setUnitCount(unitRepository.countByPropertyPropertyId(p.getPropertyId()));
        return res;
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
