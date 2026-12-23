package com.rental.dto;

import com.rental.entity.MaintenancePriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public class MaintenanceRequestDto {

    @NotNull(message = "Rental unit is required.")
    private Long unitId;

    @NotNull(message = "Tenant is required.")
    private Long tenantId;

    @NotNull(message = "Request date is required.")
    private LocalDate requestDate;

    @NotBlank(message = "Issue category is required.")
    @Size(max = 80, message = "Issue category must be at most 80 characters.")
    private String issueCategory;

    @NotBlank(message = "Description is required.")
    @Size(max = 1000, message = "Description must be at most 1000 characters.")
    private String description;

    @NotNull(message = "Priority is required.")
    private MaintenancePriority priority;

    public Long getUnitId() { return unitId; }
    public void setUnitId(Long unitId) { this.unitId = unitId; }

    public Long getTenantId() { return tenantId; }
    public void setTenantId(Long tenantId) { this.tenantId = tenantId; }

    public LocalDate getRequestDate() { return requestDate; }
    public void setRequestDate(LocalDate requestDate) { this.requestDate = requestDate; }

    public String getIssueCategory() { return issueCategory; }
    public void setIssueCategory(String issueCategory) { this.issueCategory = issueCategory; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public MaintenancePriority getPriority() { return priority; }
    public void setPriority(MaintenancePriority priority) { this.priority = priority; }
}
