package com.nexoos.knowledge.model;

public enum RelationTargetType {
    TASK("Tarefa"),
    PROJECT("Projeto"),
    GOAL("Objetivo");

    private final String description;

    RelationTargetType(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
