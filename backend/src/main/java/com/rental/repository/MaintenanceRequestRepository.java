package com.rental.repository;

import com.rental.entity.MaintenancePriority;
import com.rental.entity.MaintenanceRequest;
import com.rental.entity.MaintenanceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {

    boolean existsByUnitUnitId(Long unitId);

    boolean existsByTenantTenantId(Long tenantId);

    long countByStatusNot(MaintenanceStatus status);

    long countByStatus(MaintenanceStatus status);

    @Query("""
        SELECT m FROM MaintenanceRequest m
        JOIN FETCH m.unit u
        JOIN FETCH u.property p
        JOIN FETCH m.tenant t
        WHERE m.status <> 'RESOLVED'
          AND m.requestDate < :cutoff
        ORDER BY m.requestDate ASC
        """)
    List<MaintenanceRequest> findUnresolvedOlderThan(@Param("cutoff") LocalDate cutoff);

    @Query("""
        SELECT m FROM MaintenanceRequest m
        JOIN FETCH m.unit u
        JOIN FETCH u.property p
        JOIN FETCH m.tenant t
        WHERE t.tenantId = :tenantId
        ORDER BY m.requestDate DESC, m.requestId DESC
        """)
    List<MaintenanceRequest> findByTenantIdWithDetails(@Param("tenantId") Long tenantId);

    @Query("""
        SELECT m FROM MaintenanceRequest m
        JOIN FETCH m.unit u
        JOIN FETCH u.property p
        JOIN FETCH m.tenant t
        WHERE u.unitId = :unitId
        ORDER BY m.requestDate DESC, m.requestId DESC
        """)
    List<MaintenanceRequest> findByUnitIdWithDetails(@Param("unitId") Long unitId);

    @Query(
        value = """
            SELECT m FROM MaintenanceRequest m
            JOIN FETCH m.unit u
            JOIN FETCH u.property p
            JOIN FETCH m.tenant t
            WHERE (:status IS NULL OR m.status = :status)
              AND (:priority IS NULL OR m.priority = :priority)
              AND (:unitId IS NULL OR u.unitId = :unitId)
              AND (:tenantId IS NULL OR t.tenantId = :tenantId)
              AND (:search IS NULL OR
                   LOWER(m.issueCategory) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(m.description) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.unitNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(t.fullName) LIKE LOWER(CONCAT('%', :search, '%')))
            """,
        countQuery = """
            SELECT COUNT(m) FROM MaintenanceRequest m
            JOIN m.unit u
            JOIN u.property p
            JOIN m.tenant t
            WHERE (:status IS NULL OR m.status = :status)
              AND (:priority IS NULL OR m.priority = :priority)
              AND (:unitId IS NULL OR u.unitId = :unitId)
              AND (:tenantId IS NULL OR t.tenantId = :tenantId)
              AND (:search IS NULL OR
                   LOWER(m.issueCategory) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(m.description) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(u.unitNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(t.fullName) LIKE LOWER(CONCAT('%', :search, '%')))
            """
    )
    Page<MaintenanceRequest> searchRequests(
            @Param("search") String search,
            @Param("status") MaintenanceStatus status,
            @Param("priority") MaintenancePriority priority,
            @Param("unitId") Long unitId,
            @Param("tenantId") Long tenantId,
            Pageable pageable);
}
