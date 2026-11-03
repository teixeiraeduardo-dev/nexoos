package com.nexoos.common.model;

public enum GoalHorizon {
    SHORT_TERM("Curto Prazo"),
    MEDIUM_TERM("Médio Prazo"),
    LONG_TERM("Longo Prazo");

    private final String description;

    GoalHorizon(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
