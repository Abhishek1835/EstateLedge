package com.rental.repository;

import com.rental.entity.RentalUnit;
import com.rental.entity.UnitStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RentalUnitRepository extends JpaRepository<RentalUnit, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM RentalUnit u JOIN FETCH u.property WHERE u.unitId = :unitId")
    Optional<RentalUnit> findByIdForUpdate(@Param("unitId") Long unitId);

    boolean existsByPropertyPropertyId(Long propertyId);

    long countByPropertyPropertyId(Long propertyId);

    long countByUnitStatus(UnitStatus status);

    boolean existsByPropertyPropertyIdAndUnitNumberIgnoreCase(Long propertyId, String unitNumber);

    boolean existsByPropertyPropertyIdAndUnitNumberIgnoreCaseAndUnitIdNot(Long propertyId, String unitNumber, Long unitId);

    List<RentalUnit> findByPropertyPropertyIdOrderByFloorAscUnitNumberAsc(Long propertyId);

    List<RentalUnit> findByUnitStatusOrderByPropertyPropertyNameAscUnitNumberAsc(UnitStatus status);

    @Query(
        value = """
            SELECT u FROM RentalUnit u JOIN FETCH u.property p
            WHERE (:propertyId IS NULL OR p.propertyId = :propertyId)
              AND (:status IS NULL OR u.unitStatus = :status)
              AND (:search IS NULL OR
                   LOWER(u.unitNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyCode) LIKE LOWER(CONCAT('%', :search, '%')))
            """,
        countQuery = """
            SELECT COUNT(u) FROM RentalUnit u JOIN u.property p
            WHERE (:propertyId IS NULL OR p.propertyId = :propertyId)
              AND (:status IS NULL OR u.unitStatus = :status)
              AND (:search IS NULL OR
                   LOWER(u.unitNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(p.propertyCode) LIKE LOWER(CONCAT('%', :search, '%')))
            """
    )
    Page<RentalUnit> searchUnits(
            @Param("search") String search,
            @Param("propertyId") Long propertyId,
            @Param("status") UnitStatus status,
            Pageable pageable);

    @Query("SELECT u FROM RentalUnit u JOIN FETCH u.property WHERE u.unitStatus = 'VACANT' ORDER BY u.property.propertyName ASC, u.unitNumber ASC")
    List<RentalUnit> findVacantUnitsWithProperty();
}
