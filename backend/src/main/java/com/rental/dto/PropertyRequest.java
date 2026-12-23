package com.rental.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class PropertyRequest {

    @NotBlank(message = "Property code is required.")
    @Size(max = 30, message = "Property code must be at most 30 characters.")
    @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Property code may contain only letters, numbers, and hyphens.")
    private String propertyCode;

    @NotBlank(message = "Property name is required.")
    @Size(max = 150, message = "Property name must be at most 150 characters.")
    private String propertyName;

    @NotBlank(message = "Property type is required.")
    @Size(max = 50, message = "Property type must be at most 50 characters.")
    private String propertyType;

    @NotBlank(message = "Address is required.")
    @Size(max = 255, message = "Address must be at most 255 characters.")
    private String address;

    @NotBlank(message = "City is required.")
    @Size(max = 100, message = "City must be at most 100 characters.")
    private String city;

    @NotBlank(message = "Manager name is required.")
    @Size(max = 120, message = "Manager name must be at most 120 characters.")
    private String managerName;

    private Boolean active = Boolean.TRUE;

    public String getPropertyCode() { return propertyCode; }
    public void setPropertyCode(String propertyCode) { this.propertyCode = propertyCode; }

    public String getPropertyName() { return propertyName; }
    public void setPropertyName(String propertyName) { this.propertyName = propertyName; }

    public String getPropertyType() { return propertyType; }
    public void setPropertyType(String propertyType) { this.propertyType = propertyType; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getManagerName() { return managerName; }
    public void setManagerName(String managerName) { this.managerName = managerName; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}
