package com.nexoos.devpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SnippetRequest(
        @NotBlank(message = "O título do snippet é obrigatório.")
        @Size(max = 150, message = "O título deve ter no máximo 150 caracteres.")
        String title,

        String description,

        @NotBlank(message = "A linguagem do snippet é obrigatória.")
        @Size(max = 50, message = "A linguagem deve ter no máximo 50 caracteres.")
        String language,

        @NotBlank(message = "O código do snippet é obrigatório.")
        String codeContent,

        @Size(max = 200, message = "As tags devem ter no máximo 200 caracteres.")
        String tags,

        Long devProjectId
) {
}

