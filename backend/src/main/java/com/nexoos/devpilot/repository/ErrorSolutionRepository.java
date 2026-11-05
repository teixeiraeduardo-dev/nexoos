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
           "(:technology IS NULL OR LOWER(e.technology) LIKE LOWER(CONCAT('%', :technology, '%'))) AND " +
           "(:language IS NULL OR LOWER(e.language) = LOWER(:language)) AND " +
           "(:isVerified IS NULL OR e.isVerified = :isVerified) AND " +
           "(:devProjectId IS NULL OR e.devProject.id = :devProjectId) AND " +
           "(:query IS NULL OR LOWER(e.errorTitle) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(e.errorMessage) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(e.rootCause) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(e.solution) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY e.createdAt DESC")
    List<ErrorSolution> search(@Param("technology") String technology,
                               @Param("language") String language,
                               @Param("isVerified") Boolean isVerified,
                               @Param("devProjectId") Long devProjectId,
                               @Param("query") String query);
}

