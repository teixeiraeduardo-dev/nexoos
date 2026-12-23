package com.nexoos.projects.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.common.model.Priority;
import com.nexoos.common.model.ProjectStatus;
import com.nexoos.projects.dto.MilestoneRequest;
import com.nexoos.projects.dto.MilestoneResponse;
import com.nexoos.projects.dto.ProjectRequest;
import com.nexoos.projects.dto.ProjectResponse;
import com.nexoos.projects.model.Project;
import com.nexoos.projects.model.ProjectMilestone;
import com.nexoos.projects.repository.ProjectMilestoneRepository;
import com.nexoos.projects.repository.ProjectRepository;
import com.nexoos.tasks.repository.TaskRepository;
import org.springframework.stereotype.Service;
import com.nexoos.common.service.ReferenceCleanupService;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class ProjectService {

    private final ReferenceCleanupService referenceCleanup;

    private final ProjectRepository projectRepository;
    private final ProjectMilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;

    public ProjectService(ReferenceCleanupService referenceCleanup, ProjectRepository projectRepository, ProjectMilestoneRepository milestoneRepository, TaskRepository taskRepository) {
        this.referenceCleanup = referenceCleanup;
        this.projectRepository = projectRepository;
        this.milestoneRepository = milestoneRepository;
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> list(ProjectStatus status, Priority priority, String query) {
        return projectRepository.searchProjects(status, priority, query)
                .stream()
                .map(p -> ProjectResponse.fromEntity(p, taskRepository.findByProjectId(p.getId()).size()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse getById(Long id) {
        Project project = findProjectOrThrow(id);
        long taskCount = taskRepository.findByProjectId(id).size();
        return ProjectResponse.fromEntity(project, taskCount);
    }

    @Transactional
    public ProjectResponse create(ProjectRequest request) {
        Project project = new Project(
                request.name().trim(),
                request.description(),
                request.category(),
                request.status(),
                request.priority(),
                request.startDate(),
                request.targetDate(),
                request.repositoryUrl(),
                request.localPath()
        );
        Project saved = projectRepository.save(project);
        return ProjectResponse.fromEntity(saved, 0);
    }

    @Transactional
    public ProjectResponse update(Long id, ProjectRequest request) {
        Project project = findProjectOrThrow(id);
        project.setName(request.name().trim());
        project.setDescription(request.description());
        project.setCategory(request.category() != null ? request.category() : "GERAL");
        if (request.status() != null) project.setStatus(request.status());
        if (request.priority() != null) project.setPriority(request.priority());
        project.setStartDate(request.startDate());
        project.setTargetDate(request.targetDate());
        project.setRepositoryUrl(request.repositoryUrl());
        project.setLocalPath(request.localPath());

        Project updated = projectRepository.save(project);
        long taskCount = taskRepository.findByProjectId(id).size();
        return ProjectResponse.fromEntity(updated, taskCount);
    }

    @Transactional
    public void delete(Long id) {
        if (!projectRepository.existsById(id)) {
            throw new ResourceNotFoundException("Projeto não encontrado com ID: " + id);
        }
        referenceCleanup.beforeProjectDelete(id);
        projectRepository.deleteById(id);
    }

    // --- Milestone Management ---

    @Transactional
    public MilestoneResponse addMilestone(Long projectId, MilestoneRequest request) {
        Project project = findProjectOrThrow(projectId);
        ProjectMilestone milestone = new ProjectMilestone();
        milestone.setProject(project);
        milestone.setTitle(request.title().trim());
        milestone.setDueDate(request.dueDate());
        milestone.setCompleted(false);
        ProjectMilestone saved = milestoneRepository.save(milestone);
        return MilestoneResponse.fromEntity(saved);
    }

    @Transactional
    public MilestoneResponse toggleMilestone(Long projectId, Long milestoneId) {
        findProjectOrThrow(projectId);
        ProjectMilestone milestone = milestoneRepository.findById(milestoneId)
                .filter(m -> m.getProject().getId().equals(projectId))
                .orElseThrow(() -> new ResourceNotFoundException("Marco não encontrado com ID: " + milestoneId));
        milestone.setCompleted(!milestone.isCompleted());
        milestone.setCompletedAt(milestone.isCompleted() ? Instant.now() : null);
        ProjectMilestone saved = milestoneRepository.save(milestone);
        return MilestoneResponse.fromEntity(saved);
    }

    @Transactional
    public void deleteMilestone(Long projectId, Long milestoneId) {
        findProjectOrThrow(projectId);
        ProjectMilestone milestone = milestoneRepository.findById(milestoneId)
                .filter(m -> m.getProject().getId().equals(projectId))
                .orElseThrow(() -> new ResourceNotFoundException("Marco não encontrado neste registro"));
        milestoneRepository.delete(milestone);
    }

    private Project findProjectOrThrow(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projeto não encontrado com ID: " + id));
    }
}
