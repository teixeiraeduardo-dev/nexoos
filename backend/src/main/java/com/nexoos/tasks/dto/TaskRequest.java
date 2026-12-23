package com.nexoos.tasks.dto;

import com.nexoos.common.model.Priority;
import com.nexoos.common.model.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record TaskRequest(
        @NotBlank(message = "O título da tarefa é obrigatório")
        @Size(max = 200, message = "O título não pode exceder 200 caracteres")
        String title,

        String description,

        TaskStatus status,

        Priority priority,

        LocalDate dueDate,

        Long projectId,

        Long goalId
) {
}
