package com.rental.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class TenantRequest {

    @NotBlank(message = "Tenant code is required.")
    @Size(max = 30, message = "Tenant code must be at most 30 characters.")
    @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Tenant code may contain only letters, numbers, and hyphens.")
    private String tenantCode;

    @NotBlank(message = "Full name is required.")
    @Size(max = 150, message = "Full name must be at most 150 characters.")
    private String fullName;

    @NotBlank(message = "Phone number is required.")
    @Pattern(regexp = "^[0-9+\\-\\s]{10,15}$", message = "Enter a valid phone number (10-15 digits).")
    private String phone;

    @NotBlank(message = "Email is required.")
    @Email(message = "Enter a valid email address.")
    @Size(max = 150, message = "Email must be at most 150 characters.")
    private String email;

    @NotBlank(message = "Current address is required.")
    @Size(max = 255, message = "Current address must be at most 255 characters.")
    private String currentAddress;

    public String getTenantCode() { return tenantCode; }
    public void setTenantCode(String tenantCode) { this.tenantCode = tenantCode; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getCurrentAddress() { return currentAddress; }
    public void setCurrentAddress(String currentAddress) { this.currentAddress = currentAddress; }
}
