package com.nexoos.devpilot.repository;

import com.nexoos.devpilot.model.DevSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DevSessionRepository extends JpaRepository<DevSession, Long> {

    List<DevSession> findAllByOrderBySessionDateDescCreatedAtDesc();

    List<DevSession> findByDevProjectIdOrderBySessionDateDescCreatedAtDesc(Long devProjectId);

    @Query("SELECT s FROM DevSession s WHERE " +
           "(:devProjectId IS NULL OR s.devProject.id = :devProjectId) AND " +
           "(CAST(:query AS string) IS NULL OR LOWER(s.activitySummary) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(s.challenges) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(s.nextSteps) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
           "ORDER BY s.sessionDate DESC, s.createdAt DESC")
    List<DevSession> search(@Param("devProjectId") Long devProjectId, @Param("query") String query);
}

