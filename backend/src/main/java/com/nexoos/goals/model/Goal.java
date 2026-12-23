package com.nexoos.goals.model;

import com.nexoos.common.model.GoalHorizon;
import com.nexoos.common.model.GoalStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "goals")
public class Goal {

    /** Conta dona do registro; o Hibernate filtra e preenche pela sessão. */
    @org.hibernate.annotations.TenantId
    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private GoalHorizon horizon = GoalHorizon.MEDIUM_TERM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private GoalStatus status = GoalStatus.IN_PROGRESS;

    @Column(name = "target_date")
    private LocalDate targetDate;

    @OneToMany(mappedBy = "goal", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<GoalMilestone> milestones = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Goal() {
    }

    public Goal(String title, String description, GoalHorizon horizon, GoalStatus status, LocalDate targetDate) {
        this.title = title;
        this.description = description;
        this.horizon = horizon != null ? horizon : GoalHorizon.MEDIUM_TERM;
        this.status = status != null ? status : GoalStatus.IN_PROGRESS;
        this.targetDate = targetDate;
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

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public GoalHorizon getHorizon() {
        return horizon;
    }

    public void setHorizon(GoalHorizon horizon) {
        this.horizon = horizon;
    }

    public GoalStatus getStatus() {
        return status;
    }

    public void setStatus(GoalStatus status) {
        this.status = status;
    }

    public LocalDate getTargetDate() {
        return targetDate;
    }

    public void setTargetDate(LocalDate targetDate) {
        this.targetDate = targetDate;
    }

    public List<GoalMilestone> getMilestones() {
        return milestones;
    }

    public void setMilestones(List<GoalMilestone> milestones) {
        this.milestones = milestones;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
