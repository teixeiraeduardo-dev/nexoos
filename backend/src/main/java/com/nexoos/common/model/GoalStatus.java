package com.nexoos.common.model;

public enum GoalStatus {
    NOT_STARTED("Não Iniciado"),
    IN_PROGRESS("Em Andamento"),
    ACHIEVED("Alcançado"),
    PAUSED("Pausado");

    private final String description;

    GoalStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
