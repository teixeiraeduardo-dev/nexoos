package com.nexoos.devpilot.dto;

import java.time.Instant;
import java.time.LocalDate;

public record DevSessionResponse(
        Long id,
        Long devProjectId,
        String devProjectName,
        LocalDate sessionDate,
        Integer durationMinutes,
        String activitySummary,
        String challenges,
        String nextSteps,
        Instant createdAt
) {
}

