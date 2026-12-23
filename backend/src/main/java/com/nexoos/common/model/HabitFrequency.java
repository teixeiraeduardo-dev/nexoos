package com.nexoos.common.model;

public enum HabitFrequency {
    DAILY("Diário"),
    WEEKLY("Semanal"),
    CUSTOM("Personalizado");

    private final String description;

    HabitFrequency(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
