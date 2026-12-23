package com.nexoos.dashboard.dto;

import java.util.List;

public record DashboardResponse(
        // Task KPIs
        long totalTasks,
        long pendingTasks,
        long inProgressTasks,
        long completedTasks,
        long overdueTasks,

        // Project KPIs
        long totalProjects,
        long activeProjects,

        // Goal KPIs
        long totalGoals,
        long inProgressGoals,
        long achievedGoals,

        // Habit KPIs
        long activeHabits,
        double habitWeeklyRate,

        // Upcoming tasks (due within 7 days)
        List<UpcomingTaskSummary> upcomingTasks,

        // Overdue tasks
        List<UpcomingTaskSummary> overdueTasksList
) {

    public record UpcomingTaskSummary(
            Long id,
            String title,
            String priority,
            String dueDate,
            String projectName
    ) {
    }
}
