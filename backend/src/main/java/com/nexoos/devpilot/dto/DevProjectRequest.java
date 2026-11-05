package com.nexoos.devpilot.dto;

import com.nexoos.devpilot.model.DevProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DevProjectRequest(
        @NotBlank(message = "O nome do projeto de desenvolvimento é obrigatório.")
        @Size(max = 150, message = "O nome deve ter no máximo 150 caracteres.")
        String name,

        String description,

        @Size(max = 200, message = "As linguagens devem ter no máximo 200 caracteres.")
        String languages,

        @Size(max = 255, message = "A stack deve ter no máximo 255 caracteres.")
        String stack,

        @Size(max = 255, message = "O repositório GitHub deve ter no máximo 255 caracteres.")
        String githubRepo,

        @Size(max = 255, message = "O caminho local deve ter no máximo 255 caracteres.")
        String localPath,

        DevProjectStatus status,

        Long projectId
) {
}

