package com.rental.dto;

import com.rental.entity.UnitStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public class RentalUnitRequest {

    @NotNull(message = "Property is required.")
    private Long propertyId;

    @NotBlank(message = "Unit number is required.")
    @Size(max = 30, message = "Unit number must be at most 30 characters.")
    @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Unit number may contain only letters, numbers, and hyphens.")
    private String unitNumber;

    @NotNull(message = "Floor is required.")
    @Min(value = 0, message = "Floor cannot be negative.")
    private Integer floor;

    @NotNull(message = "Bedrooms is required.")
    @Min(value = 0, message = "Bedrooms cannot be negative.")
    private Integer bedrooms;

    @NotNull(message = "Monthly rent is required.")
    @DecimalMin(value = "0.01", message = "Monthly rent must be greater than 0.")
    private BigDecimal monthlyRent;

    // Optional on update: users may toggle INACTIVE or VACANT only; OCCUPIED is system-managed.
    private UnitStatus unitStatus;

    public Long getPropertyId() { return propertyId; }
    public void setPropertyId(Long propertyId) { this.propertyId = propertyId; }

    public String getUnitNumber() { return unitNumber; }
    public void setUnitNumber(String unitNumber) { this.unitNumber = unitNumber; }

    public Integer getFloor() { return floor; }
    public void setFloor(Integer floor) { this.floor = floor; }

    public Integer getBedrooms() { return bedrooms; }
    public void setBedrooms(Integer bedrooms) { this.bedrooms = bedrooms; }

    public BigDecimal getMonthlyRent() { return monthlyRent; }
    public void setMonthlyRent(BigDecimal monthlyRent) { this.monthlyRent = monthlyRent; }

    public UnitStatus getUnitStatus() { return unitStatus; }
    public void setUnitStatus(UnitStatus unitStatus) { this.unitStatus = unitStatus; }
}
