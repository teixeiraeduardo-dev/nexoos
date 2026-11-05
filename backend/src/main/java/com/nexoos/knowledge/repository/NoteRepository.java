package com.nexoos.knowledge.repository;

import com.nexoos.knowledge.model.Note;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NoteRepository extends JpaRepository<Note, Long> {

    List<Note> findAllByIsArchivedFalseOrderByIsFavoriteDescUpdatedAtDesc();

    List<Note> findAllByIsArchivedTrueOrderByUpdatedAtDesc();

    List<Note> findByIsFavoriteTrueAndIsArchivedFalseOrderByUpdatedAtDesc();

    @Query("SELECT DISTINCT n FROM Note n JOIN n.tags t WHERE n.isArchived = :isArchived AND LOWER(t.name) = LOWER(CAST(:tag AS string)) ORDER BY n.isFavorite DESC, n.updatedAt DESC")
    List<Note> findByTagAndArchived(@Param("tag") String tag, @Param("isArchived") boolean isArchived);

    @Query("SELECT n FROM Note n WHERE n.isArchived = :isArchived AND (LOWER(n.title) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR LOWER(n.content) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) ORDER BY n.isFavorite DESC, n.updatedAt DESC")
    List<Note> searchByTextAndArchived(@Param("query") String query, @Param("isArchived") boolean isArchived);

    @Query("SELECT DISTINCT n FROM Note n JOIN n.tags t WHERE n.isArchived = :isArchived AND LOWER(t.name) = LOWER(CAST(:tag AS string)) AND (LOWER(n.title) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR LOWER(n.content) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) ORDER BY n.isFavorite DESC, n.updatedAt DESC")
    List<Note> searchByTagAndText(@Param("tag") String tag, @Param("query") String query, @Param("isArchived") boolean isArchived);
}
