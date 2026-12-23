package com.rental.service;

import com.rental.dto.MaintenanceRequestDto;
import com.rental.dto.MaintenanceResponse;
import com.rental.dto.MaintenanceStatusUpdateRequest;
import com.rental.entity.*;
import com.rental.exception.BadRequestException;
import com.rental.exception.BusinessConflictException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.MaintenanceRequestRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MaintenanceRequestServiceTest {

    @Mock
    private MaintenanceRequestRepository maintenanceRepository;

    @Mock
    private RentalUnitService unitService;

    @Mock
    private TenantService tenantService;

    @Mock
    private LeaseRepository leaseRepository;

    @InjectMocks
    private MaintenanceRequestService service;

    private RentalUnit unit;
    private Tenant tenant;
    private MaintenanceRequest existing;

    @BeforeEach
    void setUp() {
        Property property = new Property();
        property.setPropertyId(1L);
        property.setPropertyName("Banyan Courtyard");

        unit = new RentalUnit();
        unit.setUnitId(1L);
        unit.setUnitNumber("A-101");
        unit.setProperty(property);

        tenant = new Tenant();
        tenant.setTenantId(1L);
        tenant.setFullName("Aarav Sharma");

        existing = new MaintenanceRequest();
        existing.setRequestId(10L);
        existing.setUnit(unit);
        existing.setTenant(tenant);
        existing.setRequestDate(LocalDate.now().minusDays(2));
        existing.setIssueCategory("Plumbing");
        existing.setDescription("Tap dripping");
        existing.setPriority(MaintenancePriority.HIGH);
        existing.setStatus(MaintenanceStatus.OPEN);
    }

    @Test
    void create_rejectsWhenTenantHasNoActiveLeaseOnUnit() {
        MaintenanceRequestDto dto = new MaintenanceRequestDto();
        dto.setUnitId(1L);
        dto.setTenantId(1L);
        dto.setRequestDate(LocalDate.now());
        dto.setIssueCategory("Plumbing");
        dto.setDescription("Sink leak");
        dto.setPriority(MaintenancePriority.MEDIUM);

        when(unitService.getEntity(1L)).thenReturn(unit);
        when(tenantService.getEntity(1L)).thenReturn(tenant);
        when(leaseRepository.hasActiveLeaseForUnitAndTenant(eq(1L), eq(1L), any())).thenReturn(false);

        assertThrows(BusinessConflictException.class, () -> service.create(dto));
    }

    @Test
    void updateStatus_rejectsSkippingStepsOrGoingBackward() {
        when(maintenanceRepository.findById(10L)).thenReturn(Optional.of(existing));

        MaintenanceStatusUpdateRequest skip = new MaintenanceStatusUpdateRequest();
        skip.setStatus(MaintenanceStatus.IN_PROGRESS);
        assertThrows(BusinessConflictException.class, () -> service.updateStatus(10L, skip));

        existing.setStatus(MaintenanceStatus.IN_PROGRESS);
        MaintenanceStatusUpdateRequest backward = new MaintenanceStatusUpdateRequest();
        backward.setStatus(MaintenanceStatus.ASSIGNED);
        assertThrows(BusinessConflictException.class, () -> service.updateStatus(10L, backward));
    }

    @Test
    void updateStatus_requiresResolutionNotesToResolve() {
        existing.setStatus(MaintenanceStatus.IN_PROGRESS);
        when(maintenanceRepository.findById(10L)).thenReturn(Optional.of(existing));

        MaintenanceStatusUpdateRequest resolve = new MaintenanceStatusUpdateRequest();
        resolve.setStatus(MaintenanceStatus.RESOLVED);
        resolve.setResolutionNotes("   ");

        assertThrows(BadRequestException.class, () -> service.updateStatus(10L, resolve));
    }

    @Test
    void updateStatus_allowsForwardTransitionToResolvedWithNotes() {
        existing.setStatus(MaintenanceStatus.IN_PROGRESS);
        when(maintenanceRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(maintenanceRepository.save(any(MaintenanceRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        MaintenanceStatusUpdateRequest resolve = new MaintenanceStatusUpdateRequest();
        resolve.setStatus(MaintenanceStatus.RESOLVED);
        resolve.setResolutionNotes("Replaced washer and tested tap.");

        MaintenanceResponse res = service.updateStatus(10L, resolve);
        assertEquals(MaintenanceStatus.RESOLVED, res.getStatus());
        assertEquals("Replaced washer and tested tap.", res.getResolutionNotes());
    }

    @Test
    void delete_rejectsWhenStatusNotOpen() {
        existing.setStatus(MaintenanceStatus.ASSIGNED);
        when(maintenanceRepository.findById(10L)).thenReturn(Optional.of(existing));

        assertThrows(BusinessConflictException.class, () -> service.delete(10L));
        verify(maintenanceRepository, never()).delete(any());
    }
}
