package com.rental.service;

import com.rental.entity.LeaseStatus;
import com.rental.entity.Property;
import com.rental.entity.RentalUnit;
import com.rental.entity.Tenant;
import com.rental.exception.BusinessConflictException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.MaintenanceRequestRepository;
import com.rental.repository.PropertyRepository;
import com.rental.repository.RentalUnitRepository;
import com.rental.repository.TenantRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DeletionRulesTest {

    @Mock private PropertyRepository propertyRepository;
    @Mock private RentalUnitRepository unitRepository;
    @Mock private TenantRepository tenantRepository;
    @Mock private LeaseRepository leaseRepository;
    @Mock private MaintenanceRequestRepository maintenanceRepository;

    @Test
    void propertyWithUnitsAndActiveLease_cannotBeDeactivated() {
        PropertyService service = new PropertyService(propertyRepository, unitRepository, leaseRepository);
        Property p = new Property();
        p.setPropertyId(1L);
        p.setActive(true);

        when(propertyRepository.findById(1L)).thenReturn(Optional.of(p));
        when(unitRepository.existsByPropertyPropertyId(1L)).thenReturn(true);
        when(leaseRepository.existsByPropertyAndStatusIn(1L, List.of(LeaseStatus.ACTIVE, LeaseStatus.UPCOMING)))
                .thenReturn(true);

        assertThrows(BusinessConflictException.class, () -> service.deleteOrDeactivate(1L));
        verify(propertyRepository, never()).delete(any());
    }

    @Test
    void propertyWithUnitsAndNoActiveOrUpcomingLease_isDeactivatedNotDeleted() {
        PropertyService service = new PropertyService(propertyRepository, unitRepository, leaseRepository);
        Property p = new Property();
        p.setPropertyId(1L);
        p.setActive(true);

        when(propertyRepository.findById(1L)).thenReturn(Optional.of(p));
        when(unitRepository.existsByPropertyPropertyId(1L)).thenReturn(true);
        when(leaseRepository.existsByPropertyAndStatusIn(1L, List.of(LeaseStatus.ACTIVE, LeaseStatus.UPCOMING)))
                .thenReturn(false);

        service.deleteOrDeactivate(1L);
        assertFalse(p.getActive());
        verify(propertyRepository).save(p);
        verify(propertyRepository, never()).delete(any());
    }

    @Test
    void unitWithLeaseHistory_cannotBeDeleted() {
        PropertyService propertyService = new PropertyService(propertyRepository, unitRepository, leaseRepository);
        RentalUnitService unitService = new RentalUnitService(unitRepository, propertyService, leaseRepository, maintenanceRepository);
        RentalUnit unit = new RentalUnit();
        unit.setUnitId(2L);
        unit.setUnitNumber("A-102");

        when(unitRepository.findById(2L)).thenReturn(Optional.of(unit));
        when(leaseRepository.existsByUnitUnitId(2L)).thenReturn(true);

        assertThrows(BusinessConflictException.class, () -> unitService.delete(2L));
        verify(unitRepository, never()).delete(any());
    }

    @Test
    void tenantWithMaintenanceHistory_cannotBeDeleted() {
        TenantService tenantService = new TenantService(tenantRepository, leaseRepository, maintenanceRepository);
        Tenant t = new Tenant();
        t.setTenantId(3L);
        t.setFullName("Priya Nair");

        when(tenantRepository.findById(3L)).thenReturn(Optional.of(t));
        when(leaseRepository.existsByTenantTenantId(3L)).thenReturn(false);
        when(maintenanceRepository.existsByTenantTenantId(3L)).thenReturn(true);

        assertThrows(BusinessConflictException.class, () -> tenantService.delete(3L));
        verify(tenantRepository, never()).delete(any());
    }
}
