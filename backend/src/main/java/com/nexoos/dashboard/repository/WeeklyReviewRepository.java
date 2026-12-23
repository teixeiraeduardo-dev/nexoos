package com.nexoos.dashboard.repository;

import com.nexoos.dashboard.model.WeeklyReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface WeeklyReviewRepository extends JpaRepository<WeeklyReview, Long> {

    Optional<WeeklyReview> findByWeekStartDate(LocalDate weekStartDate);

    List<WeeklyReview> findAllByOrderByWeekStartDateDesc();
}
