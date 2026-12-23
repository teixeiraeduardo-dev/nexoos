package com.nexoos.goals.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record GoalMilestoneRequest(
        @NotBlank(message = "O título do marco é obrigatório")
        @Size(max = 150, message = "O título não pode exceder 150 caracteres")
        String title,

        LocalDate dueDate
) {
}
