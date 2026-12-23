package com.rental.repository;

import com.rental.entity.Tenant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TenantRepository extends JpaRepository<Tenant, Long> {

    boolean existsByTenantCodeIgnoreCase(String tenantCode);

    boolean existsByTenantCodeIgnoreCaseAndTenantIdNot(String tenantCode, Long tenantId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndTenantIdNot(String email, Long tenantId);

    @Query("""
        SELECT t FROM Tenant t
        WHERE (:search IS NULL OR
               LOWER(t.tenantCode) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(t.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(t.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(t.email) LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Tenant> searchTenants(@Param("search") String search, Pageable pageable);
}
