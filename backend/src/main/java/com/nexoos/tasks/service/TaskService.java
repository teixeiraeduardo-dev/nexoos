package com.nexoos.tasks.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.common.model.Priority;
import com.nexoos.common.model.TaskStatus;
import com.nexoos.goals.model.Goal;
import com.nexoos.goals.repository.GoalRepository;
import com.nexoos.projects.model.Project;
import com.nexoos.projects.repository.ProjectRepository;
import com.nexoos.tasks.dto.TaskRequest;
import com.nexoos.tasks.dto.TaskResponse;
import com.nexoos.tasks.model.Task;
import com.nexoos.tasks.repository.TaskRepository;
import org.springframework.stereotype.Service;
import com.nexoos.common.service.ReferenceCleanupService;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TaskService {

    private final ReferenceCleanupService referenceCleanup;

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final GoalRepository goalRepository;

    public TaskService(ReferenceCleanupService referenceCleanup, TaskRepository taskRepository, ProjectRepository projectRepository, GoalRepository goalRepository) {
        this.referenceCleanup = referenceCleanup;
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.goalRepository = goalRepository;
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> list(TaskStatus status, Priority priority, Long projectId, Long goalId, String query) {
        return taskRepository.searchTasks(status, priority, projectId, goalId, query)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getById(Long id) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tarefa não encontrada com ID: " + id));
        return TaskResponse.fromEntity(task);
    }

    @Transactional
    public TaskResponse create(TaskRequest request) {
        Project project = null;
        if (request.projectId() != null) {
            project = projectRepository.findById(request.projectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto não encontrado com ID: " + request.projectId()));
        }

        Goal goal = null;
        if (request.goalId() != null) {
            goal = goalRepository.findById(request.goalId())
                    .orElseThrow(() -> new ResourceNotFoundException("Objetivo não encontrado com ID: " + request.goalId()));
        }

        Task task = new Task(
                request.title().trim(),
                request.description(),
                request.status() != null ? request.status() : TaskStatus.PENDING,
                request.priority() != null ? request.priority() : Priority.MEDIUM,
                request.dueDate(),
                project,
                goal
        );

        Task saved = taskRepository.save(task);
        return TaskResponse.fromEntity(saved);
    }

    @Transactional
    public TaskResponse update(Long id, TaskRequest request) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tarefa não encontrada com ID: " + id));

        Project project = null;
        if (request.projectId() != null) {
            project = projectRepository.findById(request.projectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto não encontrado com ID: " + request.projectId()));
        }

        Goal goal = null;
        if (request.goalId() != null) {
            goal = goalRepository.findById(request.goalId())
                    .orElseThrow(() -> new ResourceNotFoundException("Objetivo não encontrado com ID: " + request.goalId()));
        }

        task.setTitle(request.title().trim());
        task.setDescription(request.description());
        if (request.status() != null) {
            task.setStatus(request.status());
        }
        if (request.priority() != null) {
            task.setPriority(request.priority());
        }
        task.setDueDate(request.dueDate());
        task.setProject(project);
        task.setGoal(goal);

        Task updated = taskRepository.save(task);
        return TaskResponse.fromEntity(updated);
    }

    @Transactional
    public TaskResponse toggleComplete(Long id) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tarefa não encontrada com ID: " + id));

        if (task.getStatus() == TaskStatus.COMPLETED) {
            task.setStatus(TaskStatus.PENDING);
        } else {
            task.setStatus(TaskStatus.COMPLETED);
        }

        Task saved = taskRepository.save(task);
        return TaskResponse.fromEntity(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!taskRepository.existsById(id)) {
            throw new ResourceNotFoundException("Tarefa não encontrada com ID: " + id);
        }
        referenceCleanup.beforeTaskDelete(id);
        taskRepository.deleteById(id);
    }
}
