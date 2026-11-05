package com.nexoos.devpilot.repository;

import com.nexoos.devpilot.model.DevProject;
import com.nexoos.devpilot.model.DevProjectStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DevProjectRepository extends JpaRepository<DevProject, Long> {

    List<DevProject> findAllByOrderByCreatedAtDesc();

    List<DevProject> findByStatusOrderByCreatedAtDesc(DevProjectStatus status);

    @Query("SELECT p FROM DevProject p WHERE " +
           "(:status IS NULL OR p.status = :status) AND " +
           "(:query IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.description) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.languages) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.stack) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY p.createdAt DESC")
    List<DevProject> search(@Param("status") DevProjectStatus status, @Param("query") String query);
}

