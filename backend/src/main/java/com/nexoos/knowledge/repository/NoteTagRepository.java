package com.nexoos.knowledge.repository;

import com.nexoos.knowledge.model.NoteTag;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NoteTagRepository extends JpaRepository<NoteTag, Long> {

    List<NoteTag> findByNoteId(Long noteId);

    @Query("SELECT DISTINCT t.name FROM NoteTag t ORDER BY t.name ASC")
    List<String> findAllDistinctTagNames();
}
