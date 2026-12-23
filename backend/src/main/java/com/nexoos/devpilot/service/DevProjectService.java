package com.nexoos.devpilot.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.devpilot.dto.DevProjectRequest;
import com.nexoos.devpilot.dto.DevProjectResponse;
import com.nexoos.devpilot.model.DevProject;
import com.nexoos.devpilot.model.DevProjectStatus;
import com.nexoos.devpilot.repository.DevProjectRepository;
import com.nexoos.projects.model.Project;
import com.nexoos.projects.repository.ProjectRepository;
import org.springframework.stereotype.Service;
import com.nexoos.common.service.ReferenceCleanupService;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DevProjectService {

    private final ReferenceCleanupService referenceCleanup;

    private final DevProjectRepository devProjectRepository;
    private final ProjectRepository projectRepository;

    public DevProjectService(ReferenceCleanupService referenceCleanup, DevProjectRepository devProjectRepository, ProjectRepository projectRepository) {
        this.referenceCleanup = referenceCleanup;
        this.devProjectRepository = devProjectRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public List<DevProjectResponse> list(DevProjectStatus status, String query) {
        String cleanQuery = (query != null && !query.trim().isEmpty()) ? query.trim() : null;
        List<DevProject> projects = devProjectRepository.search(status, cleanQuery);
        return projects.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DevProjectResponse getById(Long id) {
        DevProject devProject = devProjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + id));
        return toResponse(devProject);
    }

    public DevProjectResponse create(DevProjectRequest request) {
        DevProject devProject = new DevProject(
                request.name(),
                request.description(),
                request.languages(),
                request.stack(),
                request.githubRepo(),
                request.localPath(),
                request.status()
        );

        if (request.projectId() != null) {
            Project project = projectRepository.findById(request.projectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto LifeOS não encontrado com id: " + request.projectId()));
            devProject.setProject(project);
        }

        DevProject saved = devProjectRepository.save(devProject);
        return toResponse(saved);
    }

    public DevProjectResponse update(Long id, DevProjectRequest request) {
        DevProject devProject = devProjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + id));

        devProject.setName(request.name());
        devProject.setDescription(request.description());
        devProject.setLanguages(request.languages());
        devProject.setStack(request.stack());
        devProject.setGithubRepo(request.githubRepo());
        devProject.setLocalPath(request.localPath());
        if (request.status() != null) {
            devProject.setStatus(request.status());
        }

        if (request.projectId() != null) {
            Project project = projectRepository.findById(request.projectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto LifeOS não encontrado com id: " + request.projectId()));
            devProject.setProject(project);
        } else {
            devProject.setProject(null);
        }

        return toResponse(devProject);
    }

    public void delete(Long id) {
        if (!devProjectRepository.existsById(id)) {
            throw new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + id);
        }
        referenceCleanup.beforeDevProjectDelete(id);
        devProjectRepository.deleteById(id);
    }

    public DevProjectResponse toResponse(DevProject devProject) {
        Long projectId = devProject.getProject() != null ? devProject.getProject().getId() : null;
        String projectName = devProject.getProject() != null ? devProject.getProject().getName() : null;
        int sessionsCount = devProject.getSessions() != null ? devProject.getSessions().size() : 0;
        int snippetsCount = devProject.getSnippets() != null ? devProject.getSnippets().size() : 0;
        int errorsCount = devProject.getErrorSolutions() != null ? devProject.getErrorSolutions().size() : 0;

        return new DevProjectResponse(
                devProject.getId(),
                devProject.getName(),
                devProject.getDescription(),
                devProject.getLanguages(),
                devProject.getStack(),
                devProject.getGithubRepo(),
                devProject.getLocalPath(),
                devProject.getStatus(),
                projectId,
                projectName,
                sessionsCount,
                snippetsCount,
                errorsCount,
                devProject.getCreatedAt(),
                devProject.getUpdatedAt()
        );
    }
}

