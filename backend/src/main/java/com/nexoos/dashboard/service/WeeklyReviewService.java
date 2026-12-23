package com.nexoos.dashboard.service;

import com.nexoos.common.exception.BusinessException;
import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.dashboard.dto.WeeklyReviewRequest;
import com.nexoos.dashboard.dto.WeeklyReviewResponse;
import com.nexoos.dashboard.model.WeeklyReview;
import com.nexoos.dashboard.repository.WeeklyReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WeeklyReviewService {

    private final WeeklyReviewRepository weeklyReviewRepository;

    public WeeklyReviewService(WeeklyReviewRepository weeklyReviewRepository) {
        this.weeklyReviewRepository = weeklyReviewRepository;
    }

    @Transactional(readOnly = true)
    public List<WeeklyReviewResponse> listAll() {
        return weeklyReviewRepository.findAllByOrderByWeekStartDateDesc()
                .stream()
                .map(WeeklyReviewResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public WeeklyReviewResponse getById(Long id) {
        WeeklyReview review = weeklyReviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Revisão semanal não encontrada com ID: " + id));
        return WeeklyReviewResponse.fromEntity(review);
    }

    @Transactional(readOnly = true)
    public WeeklyReviewResponse getCurrentWeek() {
        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.LocalDate weekStart = today.with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        return weeklyReviewRepository.findByWeekStartDate(weekStart)
                .map(WeeklyReviewResponse::fromEntity)
                .orElse(null);
    }

    @Transactional
    public WeeklyReviewResponse create(WeeklyReviewRequest request) {
        // Check for existing review on the same week
        weeklyReviewRepository.findByWeekStartDate(request.weekStartDate())
                .ifPresent(existing -> {
                    throw new BusinessException("Já existe uma revisão semanal para a semana iniciando em: " + request.weekStartDate());
                });

        WeeklyReview review = new WeeklyReview(
                request.weekStartDate(),
                request.weekEndDate(),
                request.summary(),
                request.learnings(),
                request.difficulties(),
                request.prioritiesNextWeek()
        );
        WeeklyReview saved = weeklyReviewRepository.save(review);
        return WeeklyReviewResponse.fromEntity(saved);
    }

    @Transactional
    public WeeklyReviewResponse update(Long id, WeeklyReviewRequest request) {
        WeeklyReview review = weeklyReviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Revisão semanal não encontrada com ID: " + id));

        review.setSummary(request.summary());
        review.setLearnings(request.learnings());
        review.setDifficulties(request.difficulties());
        review.setPrioritiesNextWeek(request.prioritiesNextWeek());

        WeeklyReview updated = weeklyReviewRepository.save(review);
        return WeeklyReviewResponse.fromEntity(updated);
    }

    @Transactional
    public void delete(Long id) {
        if (!weeklyReviewRepository.existsById(id)) {
            throw new ResourceNotFoundException("Revisão semanal não encontrada com ID: " + id);
        }
        weeklyReviewRepository.deleteById(id);
    }
}
