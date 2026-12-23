package com.nexoos.devpilot.dto;

import java.time.Instant;

public record ErrorSolutionResponse(
        Long id,
        String errorTitle,
        String errorMessage,
        String stackTrace,
        String language,
        String technology,
        String rootCause,
        String solution,
        boolean isVerified,
        Long devProjectId,
        String devProjectName,
        Instant createdAt,
        Instant updatedAt
) {
}

