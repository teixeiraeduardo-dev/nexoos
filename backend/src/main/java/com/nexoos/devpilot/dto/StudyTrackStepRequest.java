package com.nexoos.devpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StudyTrackStepRequest(
        Long id,

        @jakarta.validation.constraints.Positive
        Integer stepOrder,

        @NotBlank(message = "O título da etapa é obrigatório.")
        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String title,

        String description,

        @Size(max = 255, message = "O link do recurso deve ter no máximo 255 caracteres.")
        String resourceUrl,

        Long noteId,

        Boolean completed
) {
}

