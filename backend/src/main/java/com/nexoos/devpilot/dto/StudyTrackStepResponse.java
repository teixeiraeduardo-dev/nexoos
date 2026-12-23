package com.nexoos.devpilot.dto;

import java.time.Instant;

public record StudyTrackStepResponse(
        Long id,
        Long studyTrackId,
        Integer stepOrder,
        String title,
        String description,
        String resourceUrl,
        Long noteId,
        String noteTitle,
        boolean completed,
        Instant completedAt,
        Instant createdAt
) {
}

