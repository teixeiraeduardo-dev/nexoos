package com.nexoos.habits.model;

import com.nexoos.common.model.HabitFrequency;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "habits")
public class Habit {

    /** Conta dona do registro; o Hibernate filtra e preenche pela sessão. */
    @org.hibernate.annotations.TenantId
    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private HabitFrequency frequency = HabitFrequency.DAILY;

    @Column(name = "target_days_per_week", nullable = false)
    private int targetDaysPerWeek = 7;

    @Column(length = 20)
    private String color = "#bbf43c";

    @Column(nullable = false)
    private boolean archived = false;

    @OneToMany(mappedBy = "habit", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<HabitLog> logs = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Habit() {
    }

    public Habit(String name, String description, HabitFrequency frequency, int targetDaysPerWeek, String color) {
        this.name = name;
        this.description = description;
        this.frequency = frequency != null ? frequency : HabitFrequency.DAILY;
        this.targetDaysPerWeek = targetDaysPerWeek > 0 ? targetDaysPerWeek : 7;
        this.color = color != null ? color : "#bbf43c";
        this.archived = false;
    }

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public HabitFrequency getFrequency() {
        return frequency;
    }

    public void setFrequency(HabitFrequency frequency) {
        this.frequency = frequency;
    }

    public int getTargetDaysPerWeek() {
        return targetDaysPerWeek;
    }

    public void setTargetDaysPerWeek(int targetDaysPerWeek) {
        this.targetDaysPerWeek = targetDaysPerWeek;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public boolean isArchived() {
        return archived;
    }

    public void setArchived(boolean archived) {
        this.archived = archived;
    }

    public List<HabitLog> getLogs() {
        return logs;
    }

    public void setLogs(List<HabitLog> logs) {
        this.logs = logs;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
