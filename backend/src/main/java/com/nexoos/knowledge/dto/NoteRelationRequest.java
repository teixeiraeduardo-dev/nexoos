package com.nexoos.knowledge.dto;

import com.nexoos.knowledge.model.RelationTargetType;
import jakarta.validation.constraints.NotNull;

public record NoteRelationRequest(
        @NotNull(message = "O tipo de alvo é obrigatório")
        RelationTargetType targetType,

        @NotNull(message = "O ID do alvo é obrigatório")
        @jakarta.validation.constraints.Positive
        Long targetId
) {
}
