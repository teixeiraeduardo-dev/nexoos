package com.nexoos.devpilot.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "study_tracks")
public class StudyTrack {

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

    @Column(length = 50)
    private String category = "GERAL";

    @Column(name = "target_completion_date")
    private LocalDate targetCompletionDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StudyTrackStatus status = StudyTrackStatus.IN_PROGRESS;

    @OneToMany(mappedBy = "studyTrack", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("stepOrder ASC")
    private List<StudyTrackStep> steps = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public StudyTrack() {
    }

    public StudyTrack(String title, String description, String category, LocalDate targetCompletionDate, StudyTrackStatus status) {
        this.title = title;
        this.description = description;
        this.category = category != null ? category : "GERAL";
        this.targetCompletionDate = targetCompletionDate;
        this.status = status != null ? status : StudyTrackStatus.IN_PROGRESS;
    }

    @PrePersist
    public void prePersist() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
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

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public LocalDate getTargetCompletionDate() {
        return targetCompletionDate;
    }

    public void setTargetCompletionDate(LocalDate targetCompletionDate) {
        this.targetCompletionDate = targetCompletionDate;
    }

    public StudyTrackStatus getStatus() {
        return status;
    }

    public void setStatus(StudyTrackStatus status) {
        this.status = status;
    }

    public List<StudyTrackStep> getSteps() {
        return steps;
    }

    public void setSteps(List<StudyTrackStep> steps) {
        this.steps = steps;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}

