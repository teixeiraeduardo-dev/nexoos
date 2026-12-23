package com.nexoos.devpilot.dto;

import java.time.Instant;

public record SnippetResponse(
        Long id,
        String title,
        String description,
        String language,
        String codeContent,
        String tags,
        Long devProjectId,
        String devProjectName,
        Instant createdAt,
        Instant updatedAt
) {
}

