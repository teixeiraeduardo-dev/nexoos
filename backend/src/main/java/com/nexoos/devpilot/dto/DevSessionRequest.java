package com.nexoos.devpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record DevSessionRequest(
        @NotNull(message = "O ID do projeto de desenvolvimento é obrigatório.")
        Long devProjectId,

        @NotNull(message = "A data da sessão é obrigatória.")
        LocalDate sessionDate,

        @jakarta.validation.constraints.PositiveOrZero
        Integer durationMinutes,

        @NotBlank(message = "O resumo das atividades desenvolvidas é obrigatório.")
        String activitySummary,

        String challenges,

        String nextSteps
) {
}

