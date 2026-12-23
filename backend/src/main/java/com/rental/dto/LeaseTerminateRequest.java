package com.rental.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public class LeaseTerminateRequest {

    @NotNull(message = "Termination date is required.")
    private LocalDate terminationDate;

    public LocalDate getTerminationDate() { return terminationDate; }
    public void setTerminationDate(LocalDate terminationDate) { this.terminationDate = terminationDate; }
}
