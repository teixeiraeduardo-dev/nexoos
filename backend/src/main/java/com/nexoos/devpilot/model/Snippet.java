package com.nexoos.devpilot.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "snippets")
public class Snippet {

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

    @Column(nullable = false, length = 50)
    private String language = "plaintext";

    @Column(name = "code_content", columnDefinition = "TEXT", nullable = false)
    private String codeContent;

    @Column(length = 200)
    private String tags;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dev_project_id")
    private DevProject devProject;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Snippet() {
    }

    public Snippet(String title, String description, String language, String codeContent, String tags, DevProject devProject) {
        this.title = title;
        this.description = description;
        this.language = language != null ? language : "plaintext";
        this.codeContent = codeContent;
        this.tags = tags;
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

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getCodeContent() {
        return codeContent;
    }

    public void setCodeContent(String codeContent) {
        this.codeContent = codeContent;
    }

    public String getTags() {
        return tags;
    }

    public void setTags(String tags) {
        this.tags = tags;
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

