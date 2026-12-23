package com.nexoos.dashboard.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "weekly_reviews", uniqueConstraints = @UniqueConstraint(name = "uq_weekly_review_owner_week", columnNames = {"owner_id", "week_start_date"}))
public class WeeklyReview {

    /** Conta dona do registro; o Hibernate filtra e preenche pela sessão. */
    @org.hibernate.annotations.TenantId
    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "week_start_date", nullable = false)
    private LocalDate weekStartDate;

    @Column(name = "week_end_date", nullable = false)
    private LocalDate weekEndDate;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(columnDefinition = "TEXT")
    private String learnings;

    @Column(columnDefinition = "TEXT")
    private String difficulties;

    @Column(name = "priorities_next_week", columnDefinition = "TEXT")
    private String prioritiesNextWeek;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public WeeklyReview() {
    }

    public WeeklyReview(LocalDate weekStartDate, LocalDate weekEndDate, String summary, String learnings, String difficulties, String prioritiesNextWeek) {
        this.weekStartDate = weekStartDate;
        this.weekEndDate = weekEndDate;
        this.summary = summary;
        this.learnings = learnings;
        this.difficulties = difficulties;
        this.prioritiesNextWeek = prioritiesNextWeek;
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

    public LocalDate getWeekStartDate() {
        return weekStartDate;
    }

    public void setWeekStartDate(LocalDate weekStartDate) {
        this.weekStartDate = weekStartDate;
    }

    public LocalDate getWeekEndDate() {
        return weekEndDate;
    }

    public void setWeekEndDate(LocalDate weekEndDate) {
        this.weekEndDate = weekEndDate;
    }

    public String getSummary() {
        return summary;
    }

    public void setSummary(String summary) {
        this.summary = summary;
    }

    public String getLearnings() {
        return learnings;
    }

    public void setLearnings(String learnings) {
        this.learnings = learnings;
    }

    public String getDifficulties() {
        return difficulties;
    }

    public void setDifficulties(String difficulties) {
        this.difficulties = difficulties;
    }

    public String getPrioritiesNextWeek() {
        return prioritiesNextWeek;
    }

    public void setPrioritiesNextWeek(String prioritiesNextWeek) {
        this.prioritiesNextWeek = prioritiesNextWeek;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
