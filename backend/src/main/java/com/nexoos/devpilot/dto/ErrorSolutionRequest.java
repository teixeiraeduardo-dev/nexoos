package com.nexoos.devpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ErrorSolutionRequest(
        @NotBlank(message = "O título do erro é obrigatório.")
        @Size(max = 200, message = "O título do erro deve ter no máximo 200 caracteres.")
        String errorTitle,

        String errorMessage,

        String stackTrace,

        @Size(max = 50, message = "A linguagem deve ter no máximo 50 caracteres.")
        String language,

        @Size(max = 100, message = "A tecnologia deve ter no máximo 100 caracteres.")
        String technology,

        @NotBlank(message = "A causa raiz do erro é obrigatória.")
        String rootCause,

        @NotBlank(message = "A solução encontrada é obrigatória.")
        String solution,

        Boolean isVerified,

        Long devProjectId
) {
}

