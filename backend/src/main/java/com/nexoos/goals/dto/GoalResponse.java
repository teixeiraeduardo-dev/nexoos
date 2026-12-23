package com.nexoos.goals.dto;

import com.nexoos.common.model.GoalHorizon;
import com.nexoos.common.model.GoalStatus;
import com.nexoos.goals.model.Goal;
import com.nexoos.goals.model.GoalMilestone;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record GoalResponse(
        Long id,
        String title,
        String description,
        GoalHorizon horizon,
        GoalStatus status,
        LocalDate targetDate,
        int totalMilestones,
        int completedMilestones,
        double progressPercent,
        long linkedTaskCount,
        List<GoalMilestoneResponse> milestones,
        Instant createdAt,
        Instant updatedAt
) {

    public static GoalResponse fromEntity(Goal goal, long linkedTaskCount) {
        List<GoalMilestone> ms = goal.getMilestones();
        int total = ms != null ? ms.size() : 0;
        int completed = ms != null ? (int) ms.stream().filter(GoalMilestone::isCompleted).count() : 0;
        double progress = total > 0 ? Math.round((completed * 100.0 / total) * 10.0) / 10.0 : 0.0;

        List<GoalMilestoneResponse> milestoneDtos = ms != null
                ? ms.stream().map(GoalMilestoneResponse::fromEntity).toList()
                : List.of();

        return new GoalResponse(
                goal.getId(),
                goal.getTitle(),
                goal.getDescription(),
                goal.getHorizon(),
                goal.getStatus(),
                goal.getTargetDate(),
                total,
                completed,
                progress,
                linkedTaskCount,
                milestoneDtos,
                goal.getCreatedAt(),
                goal.getUpdatedAt()
        );
    }
}
