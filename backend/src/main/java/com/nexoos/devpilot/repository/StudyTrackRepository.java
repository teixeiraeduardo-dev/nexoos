package com.nexoos.devpilot.repository;

import com.nexoos.devpilot.model.StudyTrack;
import com.nexoos.devpilot.model.StudyTrackStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudyTrackRepository extends JpaRepository<StudyTrack, Long> {

    List<StudyTrack> findAllByOrderByCreatedAtDesc();

    @Query("SELECT t FROM StudyTrack t WHERE " +
           "(:status IS NULL OR t.status = :status) AND " +
           "(:category IS NULL OR LOWER(t.category) = LOWER(:category)) AND " +
           "(:query IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(t.description) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY t.createdAt DESC")
    List<StudyTrack> search(@Param("status") StudyTrackStatus status,
                            @Param("category") String category,
                            @Param("query") String query);
}

