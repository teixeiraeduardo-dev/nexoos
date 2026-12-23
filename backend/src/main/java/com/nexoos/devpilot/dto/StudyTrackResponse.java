package com.nexoos.devpilot.dto;

import com.nexoos.devpilot.model.StudyTrackStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record StudyTrackResponse(
        Long id,
        String title,
        String description,
        String category,
        LocalDate targetCompletionDate,
        StudyTrackStatus status,
        int totalSteps,
        int completedSteps,
        double progressPercentage,
        List<StudyTrackStepResponse> steps,
        Instant createdAt,
        Instant updatedAt
) {
}

