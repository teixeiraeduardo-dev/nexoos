package com.nexoos.devpilot.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "dev_sessions")
public class DevSession {

    /** Conta dona do registro; o Hibernate filtra e preenche pela sessão. */
    @org.hibernate.annotations.TenantId
    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dev_project_id", nullable = false)
    private DevProject devProject;

    @Column(name = "session_date", nullable = false)
    private LocalDate sessionDate;

    @Column(name = "duration_minutes", nullable = false)
    private Integer durationMinutes = 0;

    @Column(name = "activity_summary", columnDefinition = "TEXT", nullable = false)
    private String activitySummary;

    @Column(columnDefinition = "TEXT")
    private String challenges;

    @Column(name = "next_steps", columnDefinition = "TEXT")
    private String nextSteps;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public DevSession() {
    }

    public DevSession(DevProject devProject, LocalDate sessionDate, Integer durationMinutes, String activitySummary, String challenges, String nextSteps) {
        this.devProject = devProject;
        this.sessionDate = sessionDate;
        this.durationMinutes = durationMinutes != null ? durationMinutes : 0;
        this.activitySummary = activitySummary;
        this.challenges = challenges;
        this.nextSteps = nextSteps;
    }

    @PrePersist
    public void prePersist() {
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DevProject getDevProject() {
        return devProject;
    }

    public void setDevProject(DevProject devProject) {
        this.devProject = devProject;
    }

    public LocalDate getSessionDate() {
        return sessionDate;
    }

    public void setSessionDate(LocalDate sessionDate) {
        this.sessionDate = sessionDate;
    }

    public Integer getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Integer durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public String getActivitySummary() {
        return activitySummary;
    }

    public void setActivitySummary(String activitySummary) {
        this.activitySummary = activitySummary;
    }

    public String getChallenges() {
        return challenges;
    }

    public void setChallenges(String challenges) {
        this.challenges = challenges;
    }

    public String getNextSteps() {
        return nextSteps;
    }

    public void setNextSteps(String nextSteps) {
        this.nextSteps = nextSteps;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}

