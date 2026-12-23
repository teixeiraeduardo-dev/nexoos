package com.nexoos.habits.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.nexoos.habits.model.HabitLog;

public record HabitLogResponse(
        Long id,
        Long habitId,
        LocalDate logDate,
        boolean completed,
        String notes,
        Instant createdAt
) {
    public static HabitLogResponse fromEntity(HabitLog log) {
        return new HabitLogResponse(
                log.getId(),
                log.getHabit().getId(),
                log.getLogDate(),
                log.isCompleted(),
                log.getNotes(),
                log.getCreatedAt()
        );
    }
}
