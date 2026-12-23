package com.nexoos.goals.dto;

import com.nexoos.common.model.GoalHorizon;
import com.nexoos.common.model.GoalStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record GoalRequest(
        @NotBlank(message = "O título do objetivo é obrigatório")
        @Size(max = 150, message = "O título não pode exceder 150 caracteres")
        String title,

        String description,

        GoalHorizon horizon,

        GoalStatus status,

        LocalDate targetDate
) {
}
