package com.nexoos.knowledge.dto;

import com.nexoos.knowledge.model.Note;
import com.nexoos.knowledge.model.NoteTag;

import java.time.Instant;
import java.util.List;

public record NoteResponse(
        Long id,
        String title,
        String content,
        boolean isFavorite,
        boolean isArchived,
        List<String> tags,
        List<NoteRelationResponse> relations,
        Instant createdAt,
        Instant updatedAt
) {
    public static NoteResponse fromEntity(Note note, List<NoteRelationResponse> relationResponses) {
        List<String> tagNames = note.getTags() != null
                ? note.getTags().stream().map(NoteTag::getName).toList()
                : List.of();

        return new NoteResponse(
                note.getId(),
                note.getTitle(),
                note.getContent(),
                note.isFavorite(),
                note.isArchived(),
                tagNames,
                relationResponses != null ? relationResponses : List.of(),
                note.getCreatedAt(),
                note.getUpdatedAt()
        );
    }
}
