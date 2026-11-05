package com.nexoos.knowledge.dto;

import com.nexoos.common.model.Priority;
import java.time.LocalDate;

public record CreateTaskFromNoteRequest(
        String title,
        Priority priority,
        LocalDate dueDate,
        Long projectId,
        Long goalId
) {
}

