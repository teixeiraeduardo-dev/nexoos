package com.nexoos.knowledge.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.goals.repository.GoalRepository;
import com.nexoos.knowledge.dto.*;
import com.nexoos.knowledge.model.Note;
import com.nexoos.knowledge.model.NoteRelation;
import com.nexoos.knowledge.model.NoteTag;
import com.nexoos.knowledge.model.RelationTargetType;
import com.nexoos.knowledge.repository.NoteRelationRepository;
import com.nexoos.knowledge.repository.NoteRepository;
import com.nexoos.knowledge.repository.NoteTagRepository;
import com.nexoos.projects.repository.ProjectRepository;
import com.nexoos.tasks.dto.TaskResponse;
import com.nexoos.tasks.model.Task;
import com.nexoos.tasks.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class NoteService {

    private final NoteRepository noteRepository;
    private final NoteTagRepository tagRepository;
    private final NoteRelationRepository relationRepository;
    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final GoalRepository goalRepository;

    public NoteService(NoteRepository noteRepository,
                       NoteTagRepository tagRepository,
                       NoteRelationRepository relationRepository,
                       TaskRepository taskRepository,
                       ProjectRepository projectRepository,
                       GoalRepository goalRepository) {
        this.noteRepository = noteRepository;
        this.tagRepository = tagRepository;
        this.relationRepository = relationRepository;
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.goalRepository = goalRepository;
    }

    @Transactional(readOnly = true)
    public List<NoteResponse> list(Boolean isArchived, Boolean isFavorite, String tag, String query) {
        boolean archived = Boolean.TRUE.equals(isArchived);
        List<Note> notes;

        boolean hasTag = tag != null && !tag.trim().isEmpty();
        boolean hasQuery = query != null && !query.trim().isEmpty();

        if (hasTag && hasQuery) {
            notes = noteRepository.searchByTagAndText(tag.trim(), query.trim(), archived);
        } else if (hasTag) {
            notes = noteRepository.findByTagAndArchived(tag.trim(), archived);
        } else if (hasQuery) {
            notes = noteRepository.searchByTextAndArchived(query.trim(), archived);
        } else if (Boolean.TRUE.equals(isFavorite)) {
            notes = noteRepository.findByIsFavoriteTrueAndIsArchivedFalseOrderByUpdatedAtDesc();
        } else if (archived) {
            notes = noteRepository.findAllByIsArchivedTrueOrderByUpdatedAtDesc();
        } else {
            notes = noteRepository.findAllByIsArchivedFalseOrderByIsFavoriteDescUpdatedAtDesc();
        }

        return notes.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public NoteResponse getById(Long id) {
        Note note = findNoteOrThrow(id);
        return toResponse(note);
    }

    @Transactional
    public NoteResponse create(NoteRequest request) {
        Note note = new Note(
                request.title().trim(),
                request.content(),
                Boolean.TRUE.equals(request.isFavorite()),
                Boolean.TRUE.equals(request.isArchived())
        );

        // Tags
        if (request.tags() != null) {
            List<NoteTag> tags = request.tags().stream()
                    .filter(t -> t != null && !t.trim().isEmpty())
                    .map(String::trim)
                    .distinct()
                    .map(t -> new NoteTag(note, t))
                    .collect(Collectors.toList());
            note.setTags(tags);
        }

        // Relations
        if (request.relations() != null) {
            List<NoteRelation> relations = request.relations().stream()
                    .map(r -> new NoteRelation(note, r.targetType(), r.targetId()))
                    .collect(Collectors.toList());
            note.setRelations(relations);
        }

        Note saved = noteRepository.save(note);
        return toResponse(saved);
    }

    @Transactional
    public NoteResponse update(Long id, NoteRequest request) {
        Note note = findNoteOrThrow(id);
        note.setTitle(request.title().trim());
        note.setContent(request.content());
        if (request.isFavorite() != null) note.setFavorite(request.isFavorite());
        if (request.isArchived() != null) note.setArchived(request.isArchived());

        // Atualizar Tags
        note.getTags().clear();
        if (request.tags() != null) {
            request.tags().stream()
                    .filter(t -> t != null && !t.trim().isEmpty())
                    .map(String::trim)
                    .distinct()
                    .forEach(t -> note.getTags().add(new NoteTag(note, t)));
        }

        // Atualizar Relações
        note.getRelations().clear();
        if (request.relations() != null) {
            request.relations().forEach(r ->
                    note.getRelations().add(new NoteRelation(note, r.targetType(), r.targetId())));
        }

        Note updated = noteRepository.save(note);
        return toResponse(updated);
    }

    @Transactional
    public NoteResponse toggleFavorite(Long id) {
        Note note = findNoteOrThrow(id);
        note.setFavorite(!note.isFavorite());
        Note saved = noteRepository.save(note);
        return toResponse(saved);
    }

    @Transactional
    public NoteResponse toggleArchive(Long id) {
        Note note = findNoteOrThrow(id);
        note.setArchived(!note.isArchived());
        Note saved = noteRepository.save(note);
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        if (!noteRepository.existsById(id)) {
            throw new ResourceNotFoundException("Nota não encontrada com ID: " + id);
        }
        noteRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<String> getAllTags() {
        return tagRepository.findAllDistinctTagNames();
    }

    @Transactional(readOnly = true)
    public List<NoteResponse> getRelatedNotes(RelationTargetType targetType, Long targetId) {
        List<NoteRelation> relations = relationRepository.findByTargetTypeAndTargetId(targetType, targetId);
        return relations.stream()
                .map(NoteRelation::getNote)
                .distinct()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public TaskResponse createTaskFromNote(Long noteId, CreateTaskFromNoteRequest request) {
        Note note = findNoteOrThrow(noteId);

        String taskTitle = (request != null && request.title() != null && !request.title().trim().isEmpty())
                ? request.title().trim()
                : "Ação a partir de: " + note.getTitle();

        String contextSnippet = note.getContent() != null && !note.getContent().isEmpty()
                ? (note.getContent().length() > 300 ? note.getContent().substring(0, 300) + "..." : note.getContent())
                : "";

        String taskDescription = "Gerado a partir da nota #" + note.getId() + " (" + note.getTitle() + "):\n\n" + contextSnippet;

        com.nexoos.projects.model.Project project = null;
        if (request != null && request.projectId() != null) {
            project = projectRepository.findById(request.projectId()).orElse(null);
        }

        com.nexoos.goals.model.Goal goal = null;
        if (request != null && request.goalId() != null) {
            goal = goalRepository.findById(request.goalId()).orElse(null);
        }

        com.nexoos.common.model.Priority priority = (request != null && request.priority() != null)
                ? request.priority()
                : com.nexoos.common.model.Priority.MEDIUM;
        LocalDate dueDate = (request != null) ? request.dueDate() : null;

        Task task = new Task(
                taskTitle,
                taskDescription,
                com.nexoos.common.model.TaskStatus.PENDING,
                priority,
                dueDate,
                project,
                goal
        );

        Task savedTask = taskRepository.save(task);

        // Link Note to Task
        NoteRelation relation = new NoteRelation(note, RelationTargetType.TASK, savedTask.getId());
        relationRepository.save(relation);
        note.getRelations().add(relation);

        return TaskResponse.fromEntity(savedTask);
    }

    public NoteExportResponse exportMarkdown(Long id) {
        Note note = findNoteOrThrow(id);
        String safeTitle = note.getTitle().replaceAll("[^a-zA-Z0-9_-]", "_").toLowerCase();
        String filename = safeTitle + ".md";

        StringBuilder md = new StringBuilder();
        md.append("---\n");
        md.append("title: \"").append(note.getTitle().replace("\"", "\\\"")).append("\"\n");
        md.append("date: ").append(note.getCreatedAt()).append("\n");
        if (note.getTags() != null && !note.getTags().isEmpty()) {
            md.append("tags:\n");
            for (NoteTag tag : note.getTags()) {
                md.append("  - ").append(tag.getName()).append("\n");
            }
        }
        md.append("---\n\n");
        md.append("# ").append(note.getTitle()).append("\n\n");
        if (note.getContent() != null) {
            md.append(note.getContent());
        }

        return new NoteExportResponse(note.getId(), filename, md.toString());
    }

    private Note findNoteOrThrow(Long id) {
        return noteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Nota não encontrada com ID: " + id));
    }

    private NoteResponse toResponse(Note note) {
        List<NoteRelationResponse> relationResponses = new ArrayList<>();
        if (note.getRelations() != null) {
            for (NoteRelation rel : note.getRelations()) {
                String targetTitle = resolveTargetTitle(rel.getTargetType(), rel.getTargetId());
                relationResponses.add(new NoteRelationResponse(
                        rel.getId(),
                        rel.getTargetType(),
                        rel.getTargetId(),
                        targetTitle
                ));
            }
        }
        return NoteResponse.fromEntity(note, relationResponses);
    }

    private String resolveTargetTitle(RelationTargetType type, Long targetId) {
        try {
            return switch (type) {
                case TASK -> taskRepository.findById(targetId).map(t -> t.getTitle()).orElse("Tarefa #" + targetId);
                case PROJECT -> projectRepository.findById(targetId).map(p -> p.getName()).orElse("Projeto #" + targetId);
                case GOAL -> goalRepository.findById(targetId).map(g -> g.getTitle()).orElse("Objetivo #" + targetId);
            };
        } catch (Exception e) {
            return type.getDescription() + " #" + targetId;
        }
    }
}
