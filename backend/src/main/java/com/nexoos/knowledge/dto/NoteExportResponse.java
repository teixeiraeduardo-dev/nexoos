package com.nexoos.knowledge.dto;

public record NoteExportResponse(
        Long id,
        String filename,
        String markdownContent
) {
}
