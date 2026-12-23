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
           "(CAST(:category AS string) IS NULL OR LOWER(t.category) = LOWER(CAST(:category AS string))) AND " +
           "(CAST(:query AS string) IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%')) OR " +
           "LOWER(t.description) LIKE LOWER(CONCAT('%', CAST(:query AS string), '%'))) " +
           "ORDER BY t.createdAt DESC")
    List<StudyTrack> search(@Param("status") StudyTrackStatus status,
                            @Param("category") String category,
                            @Param("query") String query);
}

