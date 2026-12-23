package com.nexoos.devpilot.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "error_solutions")
public class ErrorSolution {

    /** Conta dona do registro; o Hibernate filtra e preenche pela sessão. */
    @org.hibernate.annotations.TenantId
    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "error_title", nullable = false, length = 200)
    private String errorTitle;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "stack_trace", columnDefinition = "TEXT")
    private String stackTrace;

    @Column(length = 50)
    private String language;

    @Column(length = 100)
    private String technology;

    @Column(name = "root_cause", columnDefinition = "TEXT", nullable = false)
    private String rootCause;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String solution;

    @Column(name = "is_verified", nullable = false)
    private boolean isVerified = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dev_project_id")
    private DevProject devProject;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public ErrorSolution() {
    }

    public ErrorSolution(String errorTitle, String errorMessage, String stackTrace, String language, String technology, String rootCause, String solution, boolean isVerified, DevProject devProject) {
        this.errorTitle = errorTitle;
        this.errorMessage = errorMessage;
        this.stackTrace = stackTrace;
        this.language = language;
        this.technology = technology;
        this.rootCause = rootCause;
        this.solution = solution;
        this.isVerified = isVerified;
        this.devProject = devProject;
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

    public String getErrorTitle() {
        return errorTitle;
    }

    public void setErrorTitle(String errorTitle) {
        this.errorTitle = errorTitle;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public String getStackTrace() {
        return stackTrace;
    }

    public void setStackTrace(String stackTrace) {
        this.stackTrace = stackTrace;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getTechnology() {
        return technology;
    }

    public void setTechnology(String technology) {
        this.technology = technology;
    }

    public String getRootCause() {
        return rootCause;
    }

    public void setRootCause(String rootCause) {
        this.rootCause = rootCause;
    }

    public String getSolution() {
        return solution;
    }

    public void setSolution(String solution) {
        this.solution = solution;
    }

    public boolean isVerified() {
        return isVerified;
    }

    public void setVerified(boolean verified) {
        isVerified = verified;
    }

    public DevProject getDevProject() {
        return devProject;
    }

    public void setDevProject(DevProject devProject) {
        this.devProject = devProject;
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

