package com.nexoos.goals.dto;

import com.nexoos.goals.model.GoalMilestone;

import java.time.Instant;
import java.time.LocalDate;

public record GoalMilestoneResponse(
        Long id,
        String title,
        LocalDate dueDate,
        boolean completed,
        Instant completedAt,
        Instant createdAt
) {
    public static GoalMilestoneResponse fromEntity(GoalMilestone milestone) {
        return new GoalMilestoneResponse(
                milestone.getId(),
                milestone.getTitle(),
                milestone.getDueDate(),
                milestone.isCompleted(),
                milestone.getCompletedAt(),
                milestone.getCreatedAt()
        );
    }
}
