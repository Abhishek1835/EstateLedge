package com.rental.repository;

import com.rental.entity.Property;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PropertyRepository extends JpaRepository<Property, Long> {

    boolean existsByPropertyCodeIgnoreCase(String propertyCode);

    boolean existsByPropertyCodeIgnoreCaseAndPropertyIdNot(String propertyCode, Long propertyId);

    @Query("""
        SELECT p FROM Property p
        WHERE (:active IS NULL OR p.active = :active)
          AND (:city IS NULL OR LOWER(p.city) = LOWER(:city))
          AND (:search IS NULL OR
               LOWER(p.propertyCode) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(p.propertyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(p.city) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(p.managerName) LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Property> searchProperties(
            @Param("search") String search,
            @Param("active") Boolean active,
            @Param("city") String city,
            Pageable pageable);
}
