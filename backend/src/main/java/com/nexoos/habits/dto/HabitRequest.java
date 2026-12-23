package com.nexoos.habits.dto;

import com.nexoos.common.model.HabitFrequency;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record HabitRequest(
        @NotBlank(message = "O nome do hábito é obrigatório")
        @Size(max = 120, message = "O nome não pode exceder 120 caracteres")
        String name,

        String description,

        HabitFrequency frequency,

        @Min(value = 1, message = "O alvo mínimo é 1 dia por semana")
        @Max(value = 7, message = "O alvo máximo é 7 dias por semana")
        Integer targetDaysPerWeek,

        String color,

        Boolean archived
) {
    public HabitRequest(String name, String description, HabitFrequency frequency, Integer targetDaysPerWeek, String color) {
        this(name, description, frequency, targetDaysPerWeek, color, false);
    }
}
