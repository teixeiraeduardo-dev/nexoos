package com.nexoos.devpilot.repository;

import com.nexoos.devpilot.model.Snippet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SnippetRepository extends JpaRepository<Snippet, Long> {

    List<Snippet> findAllByOrderByCreatedAtDesc();

    List<Snippet> findByLanguageIgnoreCaseOrderByCreatedAtDesc(String language);

    List<Snippet> findByDevProjectIdOrderByCreatedAtDesc(Long devProjectId);

    @Query("SELECT s FROM Snippet s WHERE " +
           "(CAST(:language AS string) IS NULL OR LOWER(s.language) = LOWER(CAST(:language AS string))) AND " +
           "(:devProjectId IS NULL OR s.devProject.id = :devProjectId) AND " +
           "(CAST(:query AS string) IS NULL OR LOWER(s.title) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(s.description) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(s.tags) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(s.codeContent) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
           "ORDER BY s.createdAt DESC")
    List<Snippet> search(@Param("language") String language,
                         @Param("devProjectId") Long devProjectId,
                         @Param("query") String query);
}

