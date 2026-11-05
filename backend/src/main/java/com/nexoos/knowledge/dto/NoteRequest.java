package com.nexoos.knowledge.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record NoteRequest(
        @NotBlank(message = "O título da nota é obrigatório")
        @Size(max = 200, message = "O título não pode exceder 200 caracteres")
        String title,

        String content,

        Boolean isFavorite,

        Boolean isArchived,

        List<@jakarta.validation.constraints.NotBlank @Size(max = 50) String> tags,

        List<@jakarta.validation.Valid @jakarta.validation.constraints.NotNull NoteRelationRequest> relations
) {
    public NoteRequest(String title, String content, Boolean isFavorite, Boolean isArchived, List<@jakarta.validation.constraints.NotBlank @Size(max = 50) String> tags) {
        this(title, content, isFavorite, isArchived, tags, List.of());
    }

    public NoteRequest(String title, String content) {
        this(title, content, false, false, List.of(), List.of());
    }
}
