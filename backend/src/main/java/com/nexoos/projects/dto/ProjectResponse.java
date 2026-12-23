package com.nexoos.projects.dto;

import com.nexoos.common.model.Priority;
import com.nexoos.common.model.ProjectStatus;
import com.nexoos.projects.model.Project;
import com.nexoos.projects.model.ProjectMilestone;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ProjectResponse(
        Long id,
        String name,
        String description,
        String category,
        ProjectStatus status,
        Priority priority,
        LocalDate startDate,
        LocalDate targetDate,
        String repositoryUrl,
        String localPath,
        int totalMilestones,
        int completedMilestones,
        double progressPercent,
        long taskCount,
        List<MilestoneResponse> milestones,
        Instant createdAt,
        Instant updatedAt
) {

    public static ProjectResponse fromEntity(Project project, long taskCount) {
        List<ProjectMilestone> ms = project.getMilestones();
        int total = ms != null ? ms.size() : 0;
        int completed = ms != null ? (int) ms.stream().filter(ProjectMilestone::isCompleted).count() : 0;
        double progress = total > 0 ? Math.round((completed * 100.0 / total) * 10.0) / 10.0 : 0.0;

        List<MilestoneResponse> milestoneDtos = ms != null
                ? ms.stream().map(MilestoneResponse::fromEntity).toList()
                : List.of();

        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getCategory(),
                project.getStatus(),
                project.getPriority(),
                project.getStartDate(),
                project.getTargetDate(),
                project.getRepositoryUrl(),
                project.getLocalPath(),
                total,
                completed,
                progress,
                taskCount,
                milestoneDtos,
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }
}
