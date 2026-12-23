package com.rental.service;

import com.rental.dto.LeaseRenewRequest;
import com.rental.dto.LeaseRequest;
import com.rental.dto.LeaseResponse;
import com.rental.dto.LeaseTerminateRequest;
import com.rental.entity.*;
import com.rental.exception.BadRequestException;
import com.rental.exception.BusinessConflictException;
import com.rental.repository.LeaseRepository;
import com.rental.repository.RentalUnitRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LeaseServiceTest {

    @Mock
    private LeaseRepository leaseRepository;

    @Mock
    private RentalUnitRepository unitRepository;

    @Mock
    private TenantService tenantService;

    @Mock
    private StatusRecalculationService recalculationService;

    @InjectMocks
    private LeaseService leaseService;

    private Property activeProperty;
    private RentalUnit vacantUnit;
    private Tenant tenant;

    @BeforeEach
    void setUp() {
        activeProperty = new Property();
        activeProperty.setPropertyId(1L);
        activeProperty.setPropertyName("Banyan Courtyard");
        activeProperty.setActive(true);

        vacantUnit = new RentalUnit();
        vacantUnit.setUnitId(10L);
        vacantUnit.setProperty(activeProperty);
        vacantUnit.setUnitNumber("A-101");
        vacantUnit.setUnitStatus(UnitStatus.VACANT);
        vacantUnit.setMonthlyRent(new BigDecimal("25000.00"));

        tenant = new Tenant();
        tenant.setTenantId(5L);
        tenant.setTenantCode("TEN-1005");
        tenant.setFullName("Aarav Sharma");
    }

    @Test
    void createLease_rejectsOverlappingDatesWithConflict() {
        LeaseRequest req = validRequest(LocalDate.now(), LocalDate.now().plusMonths(12));
        when(leaseRepository.existsByLeaseNumberIgnoreCase(anyString())).thenReturn(false);
        when(unitRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(vacantUnit));
        when(leaseRepository.existsOverlappingLease(eq(10L), any(), any(), isNull())).thenReturn(true);

        assertThrows(BusinessConflictException.class, () -> leaseService.create(req));
        verify(leaseRepository, never()).saveAndFlush(any());
    }

    @Test
    void createLease_rejectsEndDateBeforeStartDate() {
        LeaseRequest req = validRequest(LocalDate.now().plusDays(10), LocalDate.now().plusDays(5));
        assertThrows(BadRequestException.class, () -> leaseService.create(req));
    }

    @Test
    void createLease_rejectsInactiveUnit() {
        vacantUnit.setUnitStatus(UnitStatus.INACTIVE);
        LeaseRequest req = validRequest(LocalDate.now(), LocalDate.now().plusMonths(6));
        when(leaseRepository.existsByLeaseNumberIgnoreCase(anyString())).thenReturn(false);
        when(unitRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(vacantUnit));

        assertThrows(BusinessConflictException.class, () -> leaseService.create(req));
    }

    @Test
    void createLease_rejectsInactiveProperty() {
        activeProperty.setActive(false);
        LeaseRequest req = validRequest(LocalDate.now(), LocalDate.now().plusMonths(6));
        when(leaseRepository.existsByLeaseNumberIgnoreCase(anyString())).thenReturn(false);
        when(unitRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(vacantUnit));

        assertThrows(BusinessConflictException.class, () -> leaseService.create(req));
    }

    @Test
    void createLease_recalculatesUnitStatus() {
        LeaseRequest req = validRequest(LocalDate.now(), LocalDate.now().plusMonths(6));
        when(leaseRepository.existsByLeaseNumberIgnoreCase(anyString())).thenReturn(false);
        when(unitRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(vacantUnit));
        when(leaseRepository.existsOverlappingLease(eq(10L), any(), any(), isNull())).thenReturn(false);
        when(tenantService.getEntity(5L)).thenReturn(tenant);
        when(recalculationService.computeLeaseStatus(any(), any(), any())).thenReturn(LeaseStatus.ACTIVE);
        when(leaseRepository.saveAndFlush(any(Lease.class))).thenAnswer(inv -> {
            Lease l = inv.getArgument(0);
            l.setLeaseId(99L);
            return l;
        });

        LeaseResponse response = leaseService.create(req);
        assertEquals(LeaseStatus.ACTIVE, response.getLeaseStatus());
        verify(recalculationService).recalculateUnitStatus(eq(vacantUnit), any(LocalDate.class));
    }

    @Test
    void renewLease_startsDayAfterOldEndDate() {
        Lease existing = new Lease();
        existing.setLeaseId(1L);
        existing.setUnit(vacantUnit);
        existing.setTenant(tenant);
        existing.setStartDate(LocalDate.now().minusMonths(11));
        existing.setEndDate(LocalDate.now().plusDays(15));
        existing.setLeaseStatus(LeaseStatus.ACTIVE);

        LeaseRenewRequest renew = new LeaseRenewRequest();
        renew.setLeaseNumber("LSE-2027-001");
        renew.setEndDate(existing.getEndDate().plusMonths(12));
        renew.setMonthlyRent(new BigDecimal("27000.00"));
        renew.setDepositAmount(new BigDecimal("81000.00"));

        when(leaseRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(leaseRepository.existsByLeaseNumberIgnoreCase("LSE-2027-001")).thenReturn(false);
        when(unitRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(vacantUnit));
        when(leaseRepository.existsOverlappingLease(eq(10L), eq(existing.getEndDate().plusDays(1)), eq(renew.getEndDate()), isNull()))
                .thenReturn(false);
        when(recalculationService.computeLeaseStatus(any(), any(), any())).thenReturn(LeaseStatus.UPCOMING);
        when(leaseRepository.saveAndFlush(any(Lease.class))).thenAnswer(inv -> inv.getArgument(0));

        LeaseResponse response = leaseService.renew(1L, renew);
        assertEquals(existing.getEndDate().plusDays(1), response.getStartDate());
        assertEquals(LeaseStatus.UPCOMING, response.getLeaseStatus());
    }

    @Test
    void terminateLease_setsTerminatedAndRecalculatesUnit() {
        Lease existing = new Lease();
        existing.setLeaseId(2L);
        existing.setUnit(vacantUnit);
        existing.setTenant(tenant);
        existing.setStartDate(LocalDate.now().minusMonths(3));
        existing.setEndDate(LocalDate.now().plusMonths(9));
        existing.setLeaseStatus(LeaseStatus.ACTIVE);

        LeaseTerminateRequest terminate = new LeaseTerminateRequest();
        terminate.setTerminationDate(LocalDate.now());

        when(leaseRepository.findById(2L)).thenReturn(Optional.of(existing));
        when(unitRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(vacantUnit));
        when(leaseRepository.saveAndFlush(any(Lease.class))).thenAnswer(inv -> inv.getArgument(0));

        LeaseResponse response = leaseService.terminate(2L, terminate);
        assertEquals(LeaseStatus.TERMINATED, response.getLeaseStatus());
        assertEquals(LocalDate.now(), response.getEndDate());
        verify(recalculationService).recalculateUnitStatus(eq(vacantUnit), any(LocalDate.class));
    }

    private LeaseRequest validRequest(LocalDate start, LocalDate end) {
        LeaseRequest req = new LeaseRequest();
        req.setLeaseNumber("LSE-2026-999");
        req.setUnitId(10L);
        req.setTenantId(5L);
        req.setStartDate(start);
        req.setEndDate(end);
        req.setMonthlyRent(new BigDecimal("25000.00"));
        req.setDepositAmount(new BigDecimal("75000.00"));
        return req;
    }
}
