package com.nexoos.common.model;

public enum ProjectStatus {
    PLANNING("Planejamento"),
    ACTIVE("Ativo"),
    ON_HOLD("Em Espera"),
    COMPLETED("Concluído"),
    ARCHIVED("Arquivado");

    private final String description;

    ProjectStatus(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
