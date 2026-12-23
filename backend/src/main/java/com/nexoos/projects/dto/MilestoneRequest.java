package com.nexoos.projects.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record MilestoneRequest(
        @NotBlank(message = "O título do marco é obrigatório")
        @Size(max = 150, message = "O título não pode exceder 150 caracteres")
        String title,

        LocalDate dueDate,

        Boolean completed
) {
    public MilestoneRequest(String title, LocalDate dueDate) {
        this(title, dueDate, false);
    }
}
