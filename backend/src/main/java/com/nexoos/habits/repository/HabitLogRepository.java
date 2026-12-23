package com.nexoos.habits.repository;

import com.nexoos.habits.model.HabitLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface HabitLogRepository extends JpaRepository<HabitLog, Long> {

    Optional<HabitLog> findByHabitIdAndLogDate(Long habitId, LocalDate logDate);

    List<HabitLog> findByHabitIdOrderByLogDateDesc(Long habitId);

    List<HabitLog> findByLogDateBetween(LocalDate startDate, LocalDate endDate);

    List<HabitLog> findByLogDate(LocalDate logDate);

    @Query("SELECT hl FROM HabitLog hl WHERE hl.habit.id = :habitId AND hl.completed = true ORDER BY hl.logDate DESC")
    List<HabitLog> findCompletedByHabitIdOrderByLogDateDesc(@Param("habitId") Long habitId);

    @Query("SELECT COUNT(hl) FROM HabitLog hl WHERE hl.habit.id = :habitId AND hl.completed = true AND hl.logDate BETWEEN :startDate AND :endDate")
    int countCompletedInRange(@Param("habitId") Long habitId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    List<HabitLog> findByHabitIdAndLogDateBetweenOrderByLogDateAsc(Long habitId, LocalDate startDate, LocalDate endDate);
}

