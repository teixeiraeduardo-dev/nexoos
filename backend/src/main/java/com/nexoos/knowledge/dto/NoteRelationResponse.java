package com.nexoos.knowledge.dto;

import com.nexoos.knowledge.model.RelationTargetType;

public record NoteRelationResponse(
        Long id,
        RelationTargetType targetType,
        Long targetId,
        String targetTitle
) {
}
