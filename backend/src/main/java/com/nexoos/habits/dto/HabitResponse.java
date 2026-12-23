package com.nexoos.habits.dto;

import com.nexoos.common.model.HabitFrequency;
import com.nexoos.habits.model.Habit;

import java.time.Instant;
import java.time.LocalDate;

public record HabitResponse(
        Long id,
        String name,
        String description,
        HabitFrequency frequency,
        int targetDaysPerWeek,
        String color,
        boolean archived,
        int currentStreak,
        int longestStreak,
        int completionsThisWeek,
        Instant createdAt,
        Instant updatedAt
) {

    public static HabitResponse fromEntity(Habit habit, int currentStreak, int longestStreak, int completionsThisWeek) {
        return new HabitResponse(
                habit.getId(),
                habit.getName(),
                habit.getDescription(),
                habit.getFrequency(),
                habit.getTargetDaysPerWeek(),
                habit.getColor(),
                habit.isArchived(),
                currentStreak,
                longestStreak,
                completionsThisWeek,
                habit.getCreatedAt(),
                habit.getUpdatedAt()
        );
    }
}
