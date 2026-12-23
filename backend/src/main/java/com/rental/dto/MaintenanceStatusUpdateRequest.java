package com.rental.dto;

import com.rental.entity.MaintenanceStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class MaintenanceStatusUpdateRequest {

    @NotNull(message = "Status is required.")
    private MaintenanceStatus status;

    @Size(max = 1000, message = "Resolution notes must be at most 1000 characters.")
    private String resolutionNotes;

    public MaintenanceStatus getStatus() { return status; }
    public void setStatus(MaintenanceStatus status) { this.status = status; }

    public String getResolutionNotes() { return resolutionNotes; }
    public void setResolutionNotes(String resolutionNotes) { this.resolutionNotes = resolutionNotes; }
}
