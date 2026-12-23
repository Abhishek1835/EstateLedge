package com.rental.repository;

import com.rental.entity.Lease;
import com.rental.entity.LeaseStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface LeaseRepository extends JpaRepository<Lease, Long> {

    boolean existsByLeaseNumberIgnoreCase(String leaseNumber);

    boolean existsByLeaseNumberIgnoreCaseAndLeaseIdNot(String leaseNumber, Long leaseId);

    boolean existsByUnitUnitId(Long unitId);

    boolean existsByTenantTenantId(Long tenantId);

    long countByLeaseStatus(LeaseStatus status);

    @Query("""
        SELECT COUNT(l) > 0 FROM Lease l
        WHERE l.unit.unitId = :unitId
          AND l.leaseStatus <> 'TERMINATED'
          AND (:excludeLeaseId IS NULL OR l.leaseId <> :excludeLeaseId)
          AND l.startDate <= :endDate
          AND l.endDate >= :startDate
        """)
    boolean existsOverlappingLease(
            @Param("unitId") Long unitId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("excludeLeaseId") Long excludeLeaseId);

    @Query("""
        SELECT COUNT(l) > 0 FROM Lease l
        WHERE l.unit.property.propertyId = :propertyId
          AND l.leaseStatus IN :statuses
        """)
    boolean existsByPropertyAndStatusIn(
            @Param("propertyId") Long propertyId,
            @Param("statuses") Collection<LeaseStatus> statuses);

    @Query("""
        SELECT COUNT(l) > 0 FROM Lease l
        WHERE l.unit.unitId = :unitId
          AND l.leaseStatus IN :statuses
        """)
    boolean existsByUnitAndStatusIn(
            @Param("unitId") Long unitId,
            @Param("statuses") Collection<LeaseStatus> statuses);

    @Query("""
        SELECT COUNT(l) > 0 FROM Lease l
        WHERE l.unit.unitId = :unitId
          AND l.leaseStatus <> 'TERMINATED'
          AND l.startDate <= :today
          AND l.endDate >= :today
        """)
    boolean existsActiveCoveringDate(
            @Param("unitId") Long unitId,
            @Param("today") LocalDate today);

    @Query("""
        SELECT COUNT(l) > 0 FROM Lease l
        WHERE l.unit.unitId = :unitId
          AND l.tenant.tenantId = :tenantId
          AND l.leaseStatus = 'ACTIVE'
          AND l.startDate <= :today
          AND l.endDate >= :today
        """)
    boolean hasActiveLeaseForUnitAndTenant(
            @Param("unitId") Long unitId,
            @Param("tenantId") Long tenantId,
            @Param("today") LocalDate today);

    @Query("""
        SELECT l FROM Lease l
        JOIN FETCH l.unit u
        JOIN FETCH u.property p
        JOIN FETCH l.tenant t
        WHERE l.leaseStatus = 'ACTIVE'
          AND l.endDate >= :today
          AND l.endDate <= :cutoff
        ORDER BY l.endDate ASC
        """)
    List<Lease> findExpiringLeases(
            @Param("today") LocalDate today,
            @Param("cutoff") LocalDate cutoff);

    @Query("""
        SELECT l FROM Lease l
        JOIN FETCH l.unit u
        JOIN FETCH u.property p
        JOIN FETCH l.tenant t
        WHERE u.unitId = :unitId
        ORDER BY l.startDate DESC
        """)
    List<Lease> findByUnitIdWithDetails(@Param("unitId") Long unitId);

    @Query("""
        SELECT l FROM Lease l
        JOIN FETCH l.unit u
        JOIN FETCH u.property p
        JOIN FETCH l.tenant t
        WHERE t.tenantId = :tenantId
        ORDER BY l.startDate DESC
        """)
    List<Lease> findByTenantIdWithDetails(@Param("tenantId") Long tenantId);

    @Query(
        value = """
            SELECT l FROM Lease l
            JOIN FETCH l.unit u
            JOIN FETCH u.property p
            JOIN FETCH l.tenant t
            WHERE (:status IS NULL OR l.leaseStatus = :status)
              AND (:unitId IS NULL OR u.unitId = :unitId)
              AND (:tenantId IS NULL OR t.tenantId = :tenantId)
              AND (:expiringBefore IS NULL OR (l.leaseStatus = 'ACTIVE' AND l.endDate >= :today AND l.endDate <= :expiringBefore))
              AND (:search IS NULL OR
                   LOWER(l.leaseNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.unitNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(t.fullName) LIKE LOWER(CONCAT('%', :search, '%')))
            """,
        countQuery = """
            SELECT COUNT(l) FROM Lease l
            JOIN l.unit u
            JOIN u.property p
            JOIN l.tenant t
            WHERE (:status IS NULL OR l.leaseStatus = :status)
              AND (:unitId IS NULL OR u.unitId = :unitId)
              AND (:tenantId IS NULL OR t.tenantId = :tenantId)
              AND (:expiringBefore IS NULL OR (l.leaseStatus = 'ACTIVE' AND l.endDate >= :today AND l.endDate <= :expiringBefore))
              AND (:search IS NULL OR
                   LOWER(l.leaseNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.unitNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(t.fullName) LIKE LOWER(CONCAT('%', :search, '%')))
            """
    )
    Page<Lease> searchLeases(
            @Param("search") String search,
            @Param("status") LeaseStatus status,
            @Param("unitId") Long unitId,
            @Param("tenantId") Long tenantId,
            @Param("today") LocalDate today,
            @Param("expiringBefore") LocalDate expiringBefore,
            Pageable pageable);
}
