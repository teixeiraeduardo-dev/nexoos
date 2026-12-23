package com.nexoos.goals.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.common.model.GoalHorizon;
import com.nexoos.common.model.GoalStatus;
import com.nexoos.goals.dto.*;
import com.nexoos.goals.model.Goal;
import com.nexoos.goals.model.GoalMilestone;
import com.nexoos.goals.repository.GoalMilestoneRepository;
import com.nexoos.goals.repository.GoalRepository;
import com.nexoos.tasks.repository.TaskRepository;
import org.springframework.stereotype.Service;
import com.nexoos.common.service.ReferenceCleanupService;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class GoalService {

    private final ReferenceCleanupService referenceCleanup;

    private final GoalRepository goalRepository;
    private final GoalMilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;

    public GoalService(ReferenceCleanupService referenceCleanup, GoalRepository goalRepository, GoalMilestoneRepository milestoneRepository, TaskRepository taskRepository) {
        this.referenceCleanup = referenceCleanup;
        this.goalRepository = goalRepository;
        this.milestoneRepository = milestoneRepository;
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public List<GoalResponse> list(GoalHorizon horizon, GoalStatus status) {
        List<Goal> goals;
        if (horizon != null) {
            goals = goalRepository.findByHorizon(horizon);
        } else if (status != null) {
            goals = goalRepository.findByStatus(status);
        } else {
            goals = goalRepository.findAllByOrderByTargetDateAscCreatedAtDesc();
        }
        return goals.stream()
                .filter(g -> status == null || g.getStatus() == status)
                .map(g -> GoalResponse.fromEntity(g, taskRepository.findByGoalId(g.getId()).size()))
                .toList();
    }

    @Transactional(readOnly = true)
    public GoalResponse getById(Long id) {
        Goal goal = findGoalOrThrow(id);
        long taskCount = taskRepository.findByGoalId(id).size();
        return GoalResponse.fromEntity(goal, taskCount);
    }

    @Transactional
    public GoalResponse create(GoalRequest request) {
        Goal goal = new Goal(
                request.title().trim(),
                request.description(),
                request.horizon(),
                request.status(),
                request.targetDate()
        );
        Goal saved = goalRepository.save(goal);
        return GoalResponse.fromEntity(saved, 0);
    }

    @Transactional
    public GoalResponse update(Long id, GoalRequest request) {
        Goal goal = findGoalOrThrow(id);
        goal.setTitle(request.title().trim());
        goal.setDescription(request.description());
        if (request.horizon() != null) goal.setHorizon(request.horizon());
        if (request.status() != null) goal.setStatus(request.status());
        goal.setTargetDate(request.targetDate());
        Goal updated = goalRepository.save(goal);
        long taskCount = taskRepository.findByGoalId(id).size();
        return GoalResponse.fromEntity(updated, taskCount);
    }

    @Transactional
    public void delete(Long id) {
        if (!goalRepository.existsById(id)) {
            throw new ResourceNotFoundException("Objetivo não encontrado com ID: " + id);
        }
        referenceCleanup.beforeGoalDelete(id);
        goalRepository.deleteById(id);
    }

    // --- Milestone Management ---

    @Transactional
    public GoalMilestoneResponse addMilestone(Long goalId, GoalMilestoneRequest request) {
        Goal goal = findGoalOrThrow(goalId);
        GoalMilestone milestone = new GoalMilestone(goal, request.title().trim(), request.dueDate());
        GoalMilestone saved = milestoneRepository.save(milestone);
        return GoalMilestoneResponse.fromEntity(saved);
    }

    @Transactional
    public GoalMilestoneResponse toggleMilestone(Long goalId, Long milestoneId) {
        findGoalOrThrow(goalId);
        GoalMilestone milestone = milestoneRepository.findById(milestoneId)
                .filter(m -> m.getGoal().getId().equals(goalId))
                .orElseThrow(() -> new ResourceNotFoundException("Marco não encontrado com ID: " + milestoneId));
        milestone.setCompleted(!milestone.isCompleted());
        GoalMilestone saved = milestoneRepository.save(milestone);
        return GoalMilestoneResponse.fromEntity(saved);
    }

    @Transactional
    public void deleteMilestone(Long goalId, Long milestoneId) {
        findGoalOrThrow(goalId);
        GoalMilestone milestone = milestoneRepository.findById(milestoneId)
                .filter(m -> m.getGoal().getId().equals(goalId))
                .orElseThrow(() -> new ResourceNotFoundException("Marco não encontrado neste registro"));
        milestoneRepository.delete(milestone);
    }

    private Goal findGoalOrThrow(Long id) {
        return goalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Objetivo não encontrado com ID: " + id));
    }
}
