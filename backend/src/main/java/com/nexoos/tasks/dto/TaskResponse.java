package com.nexoos.tasks.dto;

import com.nexoos.common.model.Priority;
import com.nexoos.common.model.TaskStatus;
import com.nexoos.tasks.model.Task;

import java.time.Instant;
import java.time.LocalDate;

public record TaskResponse(
        Long id,
        String title,
        String description,
        TaskStatus status,
        Priority priority,
        LocalDate dueDate,
        Instant completedAt,
        Long projectId,
        String projectName,
        Long goalId,
        String goalTitle,
        Instant createdAt,
        Instant updatedAt
) {
    public static TaskResponse fromEntity(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                task.getCompletedAt(),
                task.getProject() != null ? task.getProject().getId() : null,
                task.getProject() != null ? task.getProject().getName() : null,
                task.getGoal() != null ? task.getGoal().getId() : null,
                task.getGoal() != null ? task.getGoal().getTitle() : null,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
