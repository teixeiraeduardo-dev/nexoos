package com.nexoos.devpilot.repository;

import com.nexoos.devpilot.model.ErrorSolution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ErrorSolutionRepository extends JpaRepository<ErrorSolution, Long> {

    List<ErrorSolution> findAllByOrderByCreatedAtDesc();

    @Query("SELECT e FROM ErrorSolution e WHERE " +
           "(CAST(:technology AS string) IS NULL OR LOWER(e.technology) LIKE LOWER(CONCAT('%', CAST(:technology AS string), '%'))) AND " +
           "(CAST(:language AS string) IS NULL OR LOWER(e.language) = LOWER(CAST(:language AS string))) AND " +
           "(:isVerified IS NULL OR e.isVerified = :isVerified) AND " +
           "(:devProjectId IS NULL OR e.devProject.id = :devProjectId) AND " +
           "(CAST(:query AS string) IS NULL OR LOWER(e.errorTitle) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(e.errorMessage) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(e.rootCause) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(e.solution) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
           "ORDER BY e.createdAt DESC")
    List<ErrorSolution> search(@Param("technology") String technology,
                               @Param("language") String language,
                               @Param("isVerified") Boolean isVerified,
                               @Param("devProjectId") Long devProjectId,
                               @Param("query") String query);
}

