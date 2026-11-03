package com.nexoos.projects.dto;

import com.nexoos.projects.model.ProjectMilestone;

import java.time.Instant;
import java.time.LocalDate;

public record MilestoneResponse(
        Long id,
        String title,
        LocalDate dueDate,
        boolean completed,
        Instant completedAt,
        Instant createdAt
) {
    public static MilestoneResponse fromEntity(ProjectMilestone milestone) {
        return new MilestoneResponse(
                milestone.getId(),
                milestone.getTitle(),
                milestone.getDueDate(),
                milestone.isCompleted(),
                milestone.getCompletedAt(),
                milestone.getCreatedAt()
        );
    }
}
