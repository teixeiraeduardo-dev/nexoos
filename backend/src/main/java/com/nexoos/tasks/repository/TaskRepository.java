package com.nexoos.tasks.repository;

import com.nexoos.common.model.Priority;
import com.nexoos.common.model.TaskStatus;
import com.nexoos.tasks.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

    List<Task> findByProjectId(Long projectId);

    List<Task> findByGoalId(Long goalId);

    long countByStatus(TaskStatus status);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.dueDate < :today AND t.status != 'COMPLETED' AND t.status != 'CANCELLED'")
    long countOverdueTasks(@Param("today") LocalDate today);

    @Query("SELECT t FROM Task t WHERE t.dueDate < :today AND t.status != 'COMPLETED' AND t.status != 'CANCELLED' ORDER BY t.dueDate ASC")
    List<Task> findOverdueTasks(@Param("today") LocalDate today);

    @Query("SELECT t FROM Task t WHERE t.dueDate BETWEEN :startDate AND :endDate AND t.status != 'COMPLETED' AND t.status != 'CANCELLED' ORDER BY t.dueDate ASC")
    List<Task> findUpcomingTasks(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT t FROM Task t WHERE " +
            "(:status IS NULL OR t.status = :status) AND " +
            "(:priority IS NULL OR t.priority = :priority) AND " +
            "(:projectId IS NULL OR t.project.id = :projectId) AND " +
            "(:goalId IS NULL OR t.goal.id = :goalId) AND " +
            "(CAST(:query AS string) IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
            "ORDER BY " +
            "CASE WHEN t.dueDate IS NULL THEN 1 ELSE 0 END, t.dueDate ASC, t.createdAt DESC")
    List<Task> searchTasks(
            @Param("status") TaskStatus status,
            @Param("priority") Priority priority,
            @Param("projectId") Long projectId,
            @Param("goalId") Long goalId,
            @Param("query") String query
    );
}
