package com.nexoos.habits.repository;

import com.nexoos.habits.model.Habit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HabitRepository extends JpaRepository<Habit, Long> {

    List<Habit> findByArchivedFalseOrderByIdAsc();

    @org.springframework.data.jpa.repository.Query("SELECT h FROM Habit h WHERE h.archived = false AND " +
           "(CAST(:query AS string) IS NULL OR LOWER(h.name) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(h.description) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
           "ORDER BY h.id ASC")
    List<Habit> searchHabits(@org.springframework.data.repository.query.Param("query") String query);
}
