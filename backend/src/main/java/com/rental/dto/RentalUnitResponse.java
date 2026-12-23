package com.rental.dto;

import com.rental.entity.UnitStatus;
import java.math.BigDecimal;

public class RentalUnitResponse {
    private Long unitId;
    private Long propertyId;
    private String propertyCode;
    private String propertyName;
    private Boolean propertyActive;
    private String unitNumber;
    private Integer floor;
    private Integer bedrooms;
    private BigDecimal monthlyRent;
    private UnitStatus unitStatus;

    public Long getUnitId() { return unitId; }
    public void setUnitId(Long unitId) { this.unitId = unitId; }

    public Long getPropertyId() { return propertyId; }
    public void setPropertyId(Long propertyId) { this.propertyId = propertyId; }

    public String getPropertyCode() { return propertyCode; }
    public void setPropertyCode(String propertyCode) { this.propertyCode = propertyCode; }

    public String getPropertyName() { return propertyName; }
    public void setPropertyName(String propertyName) { this.propertyName = propertyName; }

    public Boolean getPropertyActive() { return propertyActive; }
    public void setPropertyActive(Boolean propertyActive) { this.propertyActive = propertyActive; }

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
