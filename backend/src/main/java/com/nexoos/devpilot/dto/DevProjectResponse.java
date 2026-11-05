package com.nexoos.devpilot.dto;

import com.nexoos.devpilot.model.DevProjectStatus;
import java.time.Instant;

public record DevProjectResponse(
        Long id,
        String name,
        String description,
        String languages,
        String stack,
        String githubRepo,
        String localPath,
        DevProjectStatus status,
        Long projectId,
        String projectName,
        int sessionsCount,
        int snippetsCount,
        int errorsCount,
        Instant createdAt,
        Instant updatedAt
) {
}

