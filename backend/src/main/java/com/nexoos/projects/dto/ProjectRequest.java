package com.nexoos.projects.dto;

import com.nexoos.common.model.Priority;
import com.nexoos.common.model.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ProjectRequest(
        @NotBlank(message = "O nome do projeto é obrigatório")
        @Size(max = 120, message = "O nome não pode exceder 120 caracteres")
        String name,

        String description,

        String category,

        ProjectStatus status,

        Priority priority,

        LocalDate startDate,

        LocalDate targetDate,

        String repositoryUrl,

        String localPath
) {
}
