package com.rental.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public class LeaseRenewRequest {

    @NotBlank(message = "New lease number is required.")
    @Size(max = 40, message = "Lease number must be at most 40 characters.")
    @Pattern(regexp = "^[A-Za-z0-9-]+$", message = "Lease number may contain only letters, numbers, and hyphens.")
    private String leaseNumber;

    @NotNull(message = "New end date is required.")
    private LocalDate endDate;

    @NotNull(message = "Monthly rent is required.")
    @DecimalMin(value = "0.01", message = "Monthly rent must be greater than 0.")
    private BigDecimal monthlyRent;

    @NotNull(message = "Deposit amount is required.")
    @DecimalMin(value = "0.00", message = "Deposit amount must be 0 or more.")
    private BigDecimal depositAmount;

    public String getLeaseNumber() { return leaseNumber; }
    public void setLeaseNumber(String leaseNumber) { this.leaseNumber = leaseNumber; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public BigDecimal getMonthlyRent() { return monthlyRent; }
    public void setMonthlyRent(BigDecimal monthlyRent) { this.monthlyRent = monthlyRent; }

    public BigDecimal getDepositAmount() { return depositAmount; }
    public void setDepositAmount(BigDecimal depositAmount) { this.depositAmount = depositAmount; }
}
