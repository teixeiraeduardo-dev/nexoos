package com.nexoos.goals.repository;

import com.nexoos.common.model.GoalHorizon;
import com.nexoos.common.model.GoalStatus;
import com.nexoos.goals.model.Goal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GoalRepository extends JpaRepository<Goal, Long> {

    List<Goal> findAllByOrderByTargetDateAscCreatedAtDesc();

    List<Goal> findByHorizon(GoalHorizon horizon);

    List<Goal> findByStatus(GoalStatus status);

    long countByStatus(GoalStatus status);
 
    @org.springframework.data.jpa.repository.Query("SELECT g FROM Goal g WHERE " +
           "(:query IS NULL OR LOWER(g.title) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(g.description) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY g.targetDate ASC")
    List<Goal> searchGoals(@org.springframework.data.repository.query.Param("query") String query);
}

