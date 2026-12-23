package com.rental.service;

import com.rental.dto.PageResponse;
import com.rental.dto.RentalUnitRequest;
import com.rental.dto.RentalUnitResponse;
import com.rental.entity.LeaseStatus;
import com.rental.entity.Property;
import com.rental.entity.RentalUnit;
import com.rental.entity.UnitStatus;
import com.rental.exception.BadRequestException;
import com.rental.exception.BusinessConflictException;
import com.rental.exception.ResourceNotFoundException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.MaintenanceRequestRepository;
import com.rental.repository.RentalUnitRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class RentalUnitService {

    private final RentalUnitRepository unitRepository;
    private final PropertyService propertyService;
    private final LeaseRepository leaseRepository;
    private final MaintenanceRequestRepository maintenanceRepository;

    public RentalUnitService(RentalUnitRepository unitRepository,
                             PropertyService propertyService,
                             LeaseRepository leaseRepository,
                             MaintenanceRequestRepository maintenanceRepository) {
        this.unitRepository = unitRepository;
        this.propertyService = propertyService;
        this.leaseRepository = leaseRepository;
        this.maintenanceRepository = maintenanceRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<RentalUnitResponse> findAll(String search, Long propertyId, UnitStatus status, Pageable pageable) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        Page<RentalUnit> page = unitRepository.searchUnits(normalizedSearch, propertyId, status, pageable);
        List<RentalUnitResponse> content = page.getContent().stream().map(this::toResponse).toList();
        return PageResponse.from(page, content);
    }

    @Transactional(readOnly = true)
    public List<RentalUnitResponse> findByProperty(Long propertyId) {
        propertyService.getEntity(propertyId);
        return unitRepository.findByPropertyPropertyIdOrderByFloorAscUnitNumberAsc(propertyId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public RentalUnitResponse findById(Long unitId) {
        return toResponse(getEntity(unitId));
    }

    @Transactional
    public RentalUnitResponse create(RentalUnitRequest request) {
        Property property = propertyService.getEntity(request.getPropertyId());
        String unitNumber = request.getUnitNumber().trim().toUpperCase();

        if (unitRepository.existsByPropertyPropertyIdAndUnitNumberIgnoreCase(property.getPropertyId(), unitNumber)) {
            throw new BusinessConflictException("Unit '" + unitNumber + "' already exists in this property.");
        }

        if (request.getUnitStatus() == UnitStatus.OCCUPIED) {
            throw new BadRequestException("Unit status OCCUPIED cannot be set manually; it is determined by active leases.");
        }

        RentalUnit unit = new RentalUnit();
        unit.setProperty(property);
        unit.setUnitNumber(unitNumber);
        unit.setFloor(request.getFloor());
        unit.setBedrooms(request.getBedrooms());
        unit.setMonthlyRent(request.getMonthlyRent());
        unit.setUnitStatus(request.getUnitStatus() == UnitStatus.INACTIVE ? UnitStatus.INACTIVE : UnitStatus.VACANT);

        return toResponse(unitRepository.save(unit));
    }

    @Transactional
    public RentalUnitResponse update(Long unitId, RentalUnitRequest request) {
        RentalUnit unit = getEntity(unitId);
        Property property = propertyService.getEntity(request.getPropertyId());
        String unitNumber = request.getUnitNumber().trim().toUpperCase();

        if (unitRepository.existsByPropertyPropertyIdAndUnitNumberIgnoreCaseAndUnitIdNot(
                property.getPropertyId(), unitNumber, unitId)) {
            throw new BusinessConflictException("Unit '" + unitNumber + "' already exists in this property.");
        }

        if (request.getUnitStatus() != null) {
            if (request.getUnitStatus() == UnitStatus.OCCUPIED && unit.getUnitStatus() != UnitStatus.OCCUPIED) {
                throw new BadRequestException("Unit status OCCUPIED cannot be set manually; it is determined by active leases.");
            }
            if (request.getUnitStatus() == UnitStatus.INACTIVE) {
                boolean hasActiveOrUpcoming = leaseRepository.existsByUnitAndStatusIn(
                        unitId, List.of(LeaseStatus.ACTIVE, LeaseStatus.UPCOMING));
                if (hasActiveOrUpcoming) {
                    throw new BusinessConflictException(
                            "Cannot set unit INACTIVE while it has an ACTIVE or UPCOMING lease.");
                }
                unit.setUnitStatus(UnitStatus.INACTIVE);
            } else if (request.getUnitStatus() == UnitStatus.VACANT && unit.getUnitStatus() == UnitStatus.INACTIVE) {
                unit.setUnitStatus(UnitStatus.VACANT);
            }
        }

        unit.setProperty(property);
        unit.setUnitNumber(unitNumber);
        unit.setFloor(request.getFloor());
        unit.setBedrooms(request.getBedrooms());
        unit.setMonthlyRent(request.getMonthlyRent());

        return toResponse(unitRepository.save(unit));
    }

    @Transactional
    public void delete(Long unitId) {
        RentalUnit unit = getEntity(unitId);
        if (leaseRepository.existsByUnitUnitId(unitId)) {
            throw new BusinessConflictException(
                    "Cannot delete unit '" + unit.getUnitNumber() + "' because it has lease history. Set it to INACTIVE instead.");
        }
        if (maintenanceRepository.existsByUnitUnitId(unitId)) {
            throw new BusinessConflictException(
                    "Cannot delete unit '" + unit.getUnitNumber() + "' because it has maintenance history. Set it to INACTIVE instead.");
        }
        unitRepository.delete(unit);
    }

    public RentalUnit getEntity(Long unitId) {
        return unitRepository.findById(unitId)
                .orElseThrow(() -> new ResourceNotFoundException("Rental unit not found with id " + unitId + "."));
    }

    public RentalUnitResponse toResponse(RentalUnit u) {
        RentalUnitResponse res = new RentalUnitResponse();
        res.setUnitId(u.getUnitId());
        res.setPropertyId(u.getProperty().getPropertyId());
        res.setPropertyCode(u.getProperty().getPropertyCode());
        res.setPropertyName(u.getProperty().getPropertyName());
        res.setPropertyActive(u.getProperty().getActive());
        res.setUnitNumber(u.getUnitNumber());
        res.setFloor(u.getFloor());
        res.setBedrooms(u.getBedrooms());
        res.setMonthlyRent(u.getMonthlyRent());
        res.setUnitStatus(u.getUnitStatus());
        return res;
    }
}
