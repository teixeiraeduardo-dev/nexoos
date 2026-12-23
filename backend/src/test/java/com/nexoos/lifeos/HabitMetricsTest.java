package com.nexoos.lifeos;

import com.nexoos.common.exception.BusinessException;
import com.nexoos.common.model.HabitFrequency;
import com.nexoos.dashboard.service.DashboardService;
import com.nexoos.habits.dto.HabitRequest;
import com.nexoos.habits.repository.HabitRepository;
import com.nexoos.habits.service.HabitService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
@com.nexoos.support.WithAccount
class HabitMetricsTest {
    @Autowired HabitService habits;
    @Autowired HabitRepository repository;
    @Autowired DashboardService dashboard;

    @Test
    void weeklyRateUsesTargetsAndExcludesArchivedHistory() {
        repository.findAll().forEach(h -> h.setArchived(true));
        var weekly = habits.create(new HabitRequest("Weekly", null, HabitFrequency.WEEKLY, null, null));
        assertThat(weekly.targetDaysPerWeek()).isEqualTo(1);
        habits.toggleDay(weekly.id(), LocalDate.now());
        var archived = habits.create(new HabitRequest("Archived", null, HabitFrequency.DAILY, 7, null));
        habits.toggleDay(archived.id(), LocalDate.now());
        habits.toggleArchive(archived.id());
        assertThat(dashboard.getDashboard().habitWeeklyRate()).isEqualTo(100.0);
        habits.create(new HabitRequest("Custom", null, HabitFrequency.CUSTOM, 3, null));
        assertThat(dashboard.getDashboard().habitWeeklyRate()).isEqualTo(25.0);
    }

    @Test
    void validatesCheckinsAndPreservesDailyStreakAcrossMidnight() {
        var habit = habits.create(new HabitRequest("Daily", null, HabitFrequency.DAILY, 2, null));
        assertThat(habit.targetDaysPerWeek()).isEqualTo(7);
        habits.toggleDay(habit.id(), LocalDate.now().minusDays(1));
        assertThat(habits.getById(habit.id()).currentStreak()).isEqualTo(1);
        habits.toggleDay(habit.id(), LocalDate.now());
        assertThat(habits.getById(habit.id()).currentStreak()).isEqualTo(2);
        habits.toggleDay(habit.id(), LocalDate.now());
        assertThat(habits.getById(habit.id()).currentStreak()).isEqualTo(1);
        assertThatThrownBy(() -> habits.toggleDay(habit.id(), LocalDate.now().plusDays(1))).isInstanceOf(BusinessException.class);
        assertThatThrownBy(() -> habits.getLogsForRange(habit.id(), LocalDate.now(), LocalDate.now().minusDays(1))).isInstanceOf(BusinessException.class);
        habits.toggleArchive(habit.id());
        assertThatThrownBy(() -> habits.toggleDay(habit.id(), LocalDate.now())).isInstanceOf(BusinessException.class);
    }
}
