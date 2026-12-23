package com.nexoos.devpilot.model;

import com.nexoos.projects.model.Project;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "dev_projects")
public class DevProject {

    /** Conta dona do registro; o Hibernate filtra e preenche pela sessão. */
    @org.hibernate.annotations.TenantId
    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 200)
    private String languages;

    @Column(length = 255)
    private String stack;

    @Column(name = "github_repo", length = 255)
    private String githubRepo;

    @Column(name = "local_path", length = 255)
    private String localPath;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private DevProjectStatus status = DevProjectStatus.ACTIVE;

    @OneToMany(mappedBy = "devProject", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DevSession> sessions = new ArrayList<>();

    @OneToMany(mappedBy = "devProject")
    private List<Snippet> snippets = new ArrayList<>();

    @OneToMany(mappedBy = "devProject")
    private List<ErrorSolution> errorSolutions = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public DevProject() {
    }

    public DevProject(String name, String description, String languages, String stack, String githubRepo, String localPath, DevProjectStatus status) {
        this.name = name;
        this.description = description;
        this.languages = languages;
        this.stack = stack;
        this.githubRepo = githubRepo;
        this.localPath = localPath;
        this.status = status != null ? status : DevProjectStatus.ACTIVE;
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

    public Project getProject() {
        return project;
    }

    public void setProject(Project project) {
        this.project = project;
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

    public String getLanguages() {
        return languages;
    }

    public void setLanguages(String languages) {
        this.languages = languages;
    }

    public String getStack() {
        return stack;
    }

    public void setStack(String stack) {
        this.stack = stack;
    }

    public String getGithubRepo() {
        return githubRepo;
    }

    public void setGithubRepo(String githubRepo) {
        this.githubRepo = githubRepo;
    }

    public String getLocalPath() {
        return localPath;
    }

    public void setLocalPath(String localPath) {
        this.localPath = localPath;
    }

    public DevProjectStatus getStatus() {
        return status;
    }

    public void setStatus(DevProjectStatus status) {
        this.status = status;
    }

    public List<DevSession> getSessions() {
        return sessions;
    }

    public void setSessions(List<DevSession> sessions) {
        this.sessions = sessions;
    }

    public List<Snippet> getSnippets() {
        return snippets;
    }

    public void setSnippets(List<Snippet> snippets) {
        this.snippets = snippets;
    }

    public List<ErrorSolution> getErrorSolutions() {
        return errorSolutions;
    }

    public void setErrorSolutions(List<ErrorSolution> errorSolutions) {
        this.errorSolutions = errorSolutions;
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

