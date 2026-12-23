package com.nexoos.dashboard.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record WeeklyReviewRequest(
        @NotNull(message = "A data de início da semana é obrigatória")
        LocalDate weekStartDate,

        @NotNull(message = "A data de fim da semana é obrigatória")
        LocalDate weekEndDate,

        String summary,

        String learnings,

        String difficulties,

        String prioritiesNextWeek
) {
}
