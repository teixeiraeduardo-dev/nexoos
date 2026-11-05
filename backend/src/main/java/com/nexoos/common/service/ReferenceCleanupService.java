package com.nexoos.common.service;

import com.nexoos.knowledge.model.RelationTargetType;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Keeps optional links consistent before deleting their target, including polymorphic note links. */
@Service
@Transactional
public class ReferenceCleanupService {
    private final EntityManager entityManager;

    public ReferenceCleanupService(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    public void beforeProjectDelete(Long id) {
        detach("Task", "project", id);
        detach("DevProject", "project", id);
        unlink(RelationTargetType.PROJECT, id);
        entityManager.clear();
    }

    public void beforeGoalDelete(Long id) {
        detach("Task", "goal", id);
        unlink(RelationTargetType.GOAL, id);
        entityManager.clear();
    }

    public void beforeTaskDelete(Long id) {
        unlink(RelationTargetType.TASK, id);
        entityManager.clear();
    }

    public void beforeNoteDelete(Long id) {
        detach("StudyTrackStep", "note", id);
        entityManager.clear();
    }

    public void beforeDevProjectDelete(Long id) {
        detach("Snippet", "devProject", id);
        detach("ErrorSolution", "devProject", id);
        entityManager.clear();
    }

    private void detach(String entity, String field, Long id) {
        entityManager.flush();
        entityManager.createQuery("update " + entity + " e set e." + field + " = null where e." + field + ".id = :id")
                .setParameter("id", id).executeUpdate();
    }

    private void unlink(RelationTargetType type, Long id) {
        entityManager.flush();
        entityManager.createQuery("delete from NoteRelation r where r.targetType = :type and r.targetId = :id")
                .setParameter("type", type).setParameter("id", id).executeUpdate();
    }
}
