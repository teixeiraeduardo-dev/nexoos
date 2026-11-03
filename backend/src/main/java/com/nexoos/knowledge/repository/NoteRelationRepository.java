package com.nexoos.knowledge.repository;

import com.nexoos.knowledge.model.NoteRelation;
import com.nexoos.knowledge.model.RelationTargetType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NoteRelationRepository extends JpaRepository<NoteRelation, Long> {

    List<NoteRelation> findByNoteId(Long noteId);

    List<NoteRelation> findByTargetTypeAndTargetId(RelationTargetType targetType, Long targetId);

    void deleteByNoteId(Long noteId);
}
