package com.nexoos.habits.service;

import com.nexoos.common.exception.BusinessException;
import com.nexoos.common.model.HabitFrequency;
import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.habits.dto.HabitLogResponse;
import com.nexoos.habits.dto.HabitRequest;
import com.nexoos.habits.dto.HabitResponse;
import com.nexoos.habits.model.Habit;
import com.nexoos.habits.model.HabitLog;
import com.nexoos.habits.repository.HabitLogRepository;
import com.nexoos.habits.repository.HabitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

@Service
public class HabitService {

    private final HabitRepository habitRepository;
    private final HabitLogRepository habitLogRepository;

    public HabitService(HabitRepository habitRepository, HabitLogRepository habitLogRepository) {
        this.habitRepository = habitRepository;
        this.habitLogRepository = habitLogRepository;
    }

    @Transactional(readOnly = true)
    public List<HabitResponse> listActive() {
        return habitRepository.findByArchivedFalseOrderByIdAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HabitResponse> listAll() {
        return habitRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public HabitResponse getById(Long id) {
        Habit habit = findHabitOrThrow(id);
        return toResponse(habit);
    }

    @Transactional
    public HabitResponse create(HabitRequest request) {
        Habit habit = new Habit(
                request.name().trim(),
                request.description(),
                request.frequency(),
                weeklyTarget(request.frequency(), request.targetDaysPerWeek()),
                request.color()
        );
        habit.setArchived(Boolean.TRUE.equals(request.archived()));
        Habit saved = habitRepository.save(habit);
        return toResponse(saved);
    }

    @Transactional
    public HabitResponse update(Long id, HabitRequest request) {
        Habit habit = findHabitOrThrow(id);
        habit.setName(request.name().trim());
        habit.setDescription(request.description());
        if (request.frequency() != null) habit.setFrequency(request.frequency());
        habit.setTargetDaysPerWeek(weeklyTarget(habit.getFrequency(), request.targetDaysPerWeek() != null ? request.targetDaysPerWeek() : habit.getTargetDaysPerWeek()));
        if (request.color() != null) habit.setColor(request.color());
        if (request.archived() != null) habit.setArchived(request.archived());
        Habit updated = habitRepository.save(habit);
        return toResponse(updated);
    }

    @Transactional
    public HabitResponse toggleArchive(Long id) {
        Habit habit = findHabitOrThrow(id);
        habit.setArchived(!habit.isArchived());
        Habit saved = habitRepository.save(habit);
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!habitRepository.existsById(id)) {
            throw new ResourceNotFoundException("Hábito não encontrado com ID: " + id);
        }
        habitRepository.deleteById(id);
    }

    // --- Habit Logging (Check-in) ---

    @Transactional
    public HabitLogResponse toggleDay(Long habitId, LocalDate date) {
        Habit habit = findHabitOrThrow(habitId);
        if (habit.isArchived()) throw new BusinessException("Reative o hábito antes de alterar check-ins.");
        if (date.isAfter(LocalDate.now())) throw new BusinessException("Não é possível registrar check-in futuro.");
        var existing = habitLogRepository.findByHabitIdAndLogDate(habitId, date);

        if (existing.isPresent()) {
            // Toggle: if log exists, remove it (uncheck)
            habitLogRepository.delete(existing.get());
            return null; // Signal removal
        }

        // Create new completion log
        HabitLog log = new HabitLog(habit, date, true, null);
        HabitLog saved = habitLogRepository.save(log);
        return HabitLogResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<HabitLogResponse> getLogsForRange(Long habitId, LocalDate startDate, LocalDate endDate) {
        findHabitOrThrow(habitId);
        if (endDate.isBefore(startDate)) throw new BusinessException("O fim do intervalo deve ser posterior ao início.");
        return habitLogRepository.findByHabitIdAndLogDateBetweenOrderByLogDateAsc(habitId, startDate, endDate)
                .stream()
                .map(HabitLogResponse::fromEntity)
                .toList();
    }

    // --- Streak Calculations ---

    private int calculateCurrentStreak(Long habitId) {
        List<HabitLog> completedLogs = habitLogRepository.findCompletedByHabitIdOrderByLogDateDesc(habitId);
        if (completedLogs.isEmpty()) return 0;

        int streak = 0;
        LocalDate expectedDate = LocalDate.now();

        // Check if today was completed; if not, start from yesterday
        if (!completedLogs.isEmpty() && !completedLogs.getFirst().getLogDate().equals(LocalDate.now())) {
            expectedDate = LocalDate.now().minusDays(1);
        }

        for (HabitLog log : completedLogs) {
            if (log.getLogDate().equals(expectedDate)) {
                streak++;
                expectedDate = expectedDate.minusDays(1);
            } else if (log.getLogDate().isBefore(expectedDate)) {
                break;
            }
        }

        return streak;
    }

    private int calculateLongestStreak(Long habitId) {
        List<HabitLog> completedLogs = habitLogRepository.findCompletedByHabitIdOrderByLogDateDesc(habitId);
        if (completedLogs.isEmpty()) return 0;

        // Sort ascending for longest streak calculation
        List<LocalDate> dates = completedLogs.stream()
                .map(HabitLog::getLogDate)
                .sorted()
                .toList();

        int longest = 1;
        int current = 1;

        for (int i = 1; i < dates.size(); i++) {
            if (dates.get(i).equals(dates.get(i - 1).plusDays(1))) {
                current++;
            } else {
                longest = Math.max(longest, current);
                current = 1;
            }
        }

        return Math.max(longest, current);
    }

    private int calculateCompletionsThisWeek(Long habitId) {
        LocalDate today = LocalDate.now();
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
        return habitLogRepository.countCompletedInRange(habitId, weekStart, weekEnd);
    }

    private HabitResponse toResponse(Habit habit) {
        int currentStreak = calculateCurrentStreak(habit.getId());
        int longestStreak = calculateLongestStreak(habit.getId());
        int completionsThisWeek = calculateCompletionsThisWeek(habit.getId());
        return HabitResponse.fromEntity(habit, currentStreak, longestStreak, completionsThisWeek);
    }

    private int weeklyTarget(HabitFrequency frequency, Integer requested) {
        if (frequency == null || frequency == HabitFrequency.DAILY) return 7;
        if (frequency == HabitFrequency.WEEKLY) return 1;
        return requested != null ? requested : 7;
    }

    private Habit findHabitOrThrow(Long id) {
        return habitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hábito não encontrado com ID: " + id));
    }
}
