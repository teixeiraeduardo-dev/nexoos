package com.nexoos.dashboard.dto;

import com.nexoos.dashboard.model.WeeklyReview;

import java.time.Instant;
import java.time.LocalDate;

public record WeeklyReviewResponse(
        Long id,
        LocalDate weekStartDate,
        LocalDate weekEndDate,
        String summary,
        String learnings,
        String difficulties,
        String prioritiesNextWeek,
        Instant createdAt,
        Instant updatedAt
) {
    public static WeeklyReviewResponse fromEntity(WeeklyReview review) {
        return new WeeklyReviewResponse(
                review.getId(),
                review.getWeekStartDate(),
                review.getWeekEndDate(),
                review.getSummary(),
                review.getLearnings(),
                review.getDifficulties(),
                review.getPrioritiesNextWeek(),
                review.getCreatedAt(),
                review.getUpdatedAt()
        );
    }
}
