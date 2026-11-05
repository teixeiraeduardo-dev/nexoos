package com.nexoos.dashboard.service;

import com.nexoos.common.model.GoalStatus;
import com.nexoos.common.model.ProjectStatus;
import com.nexoos.common.model.TaskStatus;
import com.nexoos.dashboard.dto.DashboardResponse;
import com.nexoos.goals.repository.GoalRepository;
import com.nexoos.habits.repository.HabitLogRepository;
import com.nexoos.habits.repository.HabitRepository;
import com.nexoos.projects.repository.ProjectRepository;
import com.nexoos.tasks.model.Task;
import com.nexoos.tasks.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

@Service
public class DashboardService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final GoalRepository goalRepository;
    private final HabitRepository habitRepository;
    private final HabitLogRepository habitLogRepository;

    public DashboardService(
            TaskRepository taskRepository,
            ProjectRepository projectRepository,
            GoalRepository goalRepository,
            HabitRepository habitRepository,
            HabitLogRepository habitLogRepository) {
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.goalRepository = goalRepository;
        this.habitRepository = habitRepository;
        this.habitLogRepository = habitLogRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard() {
        LocalDate today = LocalDate.now();
        LocalDate weekEnd = today.plusDays(7);
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEndSunday = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));

        // Task KPIs
        long totalTasks = taskRepository.count();
        long pendingTasks = taskRepository.countByStatus(TaskStatus.PENDING);
        long inProgressTasks = taskRepository.countByStatus(TaskStatus.IN_PROGRESS);
        long completedTasks = taskRepository.countByStatus(TaskStatus.COMPLETED);
        long overdueTasks = taskRepository.countOverdueTasks(today);

        // Project KPIs
        long totalProjects = projectRepository.count();
        long activeProjects = projectRepository.countByStatus(ProjectStatus.ACTIVE);

        // Goal KPIs
        long totalGoals = goalRepository.count();
        long inProgressGoals = goalRepository.countByStatus(GoalStatus.IN_PROGRESS);
        long achievedGoals = goalRepository.countByStatus(GoalStatus.ACHIEVED);

        // Habit KPIs
        long activeHabits = habitRepository.findByArchivedFalseOrderByIdAsc().size();
        double habitWeeklyRate = calculateHabitWeeklyRate(weekStart, weekEndSunday, activeHabits);

        // Upcoming and Overdue Tasks
        List<DashboardResponse.UpcomingTaskSummary> upcomingTasks = taskRepository.findUpcomingTasks(today, weekEnd)
                .stream()
                .limit(8)
                .map(this::toTaskSummary)
                .toList();

        List<DashboardResponse.UpcomingTaskSummary> overdueTasksList = taskRepository.findOverdueTasks(today)
                .stream()
                .limit(5)
                .map(this::toTaskSummary)
                .toList();

        return new DashboardResponse(
                totalTasks, pendingTasks, inProgressTasks, completedTasks, overdueTasks,
                totalProjects, activeProjects,
                totalGoals, inProgressGoals, achievedGoals,
                activeHabits, habitWeeklyRate,
                upcomingTasks, overdueTasksList
        );
    }

    private double calculateHabitWeeklyRate(LocalDate weekStart, LocalDate weekEnd, long activeHabits) {
        if (activeHabits == 0) return 0.0;
        int target = 0;
        int completions = 0;
        for (var habit : habitRepository.findByArchivedFalseOrderByIdAsc()) {
            target += habit.getTargetDaysPerWeek();
            completions += Math.min(habit.getTargetDaysPerWeek(),
                    habitLogRepository.countCompletedInRange(habit.getId(), weekStart, weekEnd));
        }
        return target == 0 ? 0.0 : Math.round(completions * 1000.0 / target) / 10.0;
    }

    private DashboardResponse.UpcomingTaskSummary toTaskSummary(Task task) {
        return new DashboardResponse.UpcomingTaskSummary(
                task.getId(),
                task.getTitle(),
                task.getPriority().name(),
                task.getDueDate() != null ? task.getDueDate().toString() : null,
                task.getProject() != null ? task.getProject().getName() : null
        );
    }
}
