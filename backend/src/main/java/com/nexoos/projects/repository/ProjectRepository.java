package com.nexoos.projects.repository;

import com.nexoos.common.model.Priority;
import com.nexoos.common.model.ProjectStatus;
import com.nexoos.projects.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findAllByOrderByCreatedAtDesc();

    List<Project> findByStatus(ProjectStatus status);

    long countByStatus(ProjectStatus status);

    @Query("SELECT p FROM Project p WHERE " +
            "(:status IS NULL OR p.status = :status) AND " +
            "(:priority IS NULL OR p.priority = :priority) AND " +
            "(CAST(:query AS string) IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR LOWER(p.description) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
            "ORDER BY p.createdAt DESC")
    List<Project> searchProjects(
            @Param("status") ProjectStatus status,
            @Param("priority") Priority priority,
            @Param("query") String query
    );
}
