package com.rental.exception;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

public class ApiErrorResponse {
    private Instant timestamp;
    private int status;
    private String message;
    private Map<String, String> fieldErrors = new LinkedHashMap<>();

    public ApiErrorResponse() {
    }

    public ApiErrorResponse(Instant timestamp, int status, String message, Map<String, String> fieldErrors) {
        this.timestamp = timestamp;
        this.status = status;
        this.message = message;
        this.fieldErrors = fieldErrors != null ? fieldErrors : new LinkedHashMap<>();
    }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }

    public int getStatus() { return status; }
    public void setStatus(int status) { this.status = status; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public Map<String, String> getFieldErrors() { return fieldErrors; }
    public void setFieldErrors(Map<String, String> fieldErrors) { this.fieldErrors = fieldErrors; }
}
