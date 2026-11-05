package com.nexoos.devpilot.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.devpilot.dto.StudyTrackRequest;
import com.nexoos.devpilot.dto.StudyTrackResponse;
import com.nexoos.devpilot.dto.StudyTrackStepRequest;
import com.nexoos.devpilot.dto.StudyTrackStepResponse;
import com.nexoos.devpilot.model.StudyTrack;
import com.nexoos.devpilot.model.StudyTrackStatus;
import com.nexoos.devpilot.model.StudyTrackStep;
import com.nexoos.devpilot.repository.StudyTrackRepository;
import com.nexoos.devpilot.repository.StudyTrackStepRepository;
import com.nexoos.knowledge.model.Note;
import com.nexoos.knowledge.repository.NoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class StudyTrackService {

    private final StudyTrackRepository studyTrackRepository;
    private final StudyTrackStepRepository studyTrackStepRepository;
    private final NoteRepository noteRepository;

    public StudyTrackService(StudyTrackRepository studyTrackRepository,
                             StudyTrackStepRepository studyTrackStepRepository,
                             NoteRepository noteRepository) {
        this.studyTrackRepository = studyTrackRepository;
        this.studyTrackStepRepository = studyTrackStepRepository;
        this.noteRepository = noteRepository;
    }

    @Transactional(readOnly = true)
    public List<StudyTrackResponse> list(StudyTrackStatus status, String category, String query) {
        String cleanCat = (category != null && !category.trim().isEmpty()) ? category.trim() : null;
        String cleanQuery = (query != null && !query.trim().isEmpty()) ? query.trim() : null;
        List<StudyTrack> tracks = studyTrackRepository.search(status, cleanCat, cleanQuery);
        return tracks.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public StudyTrackResponse getById(Long id) {
        StudyTrack track = studyTrackRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Trilha de estudo não encontrada com id: " + id));
        return toResponse(track);
    }

    public StudyTrackResponse create(StudyTrackRequest request) {
        StudyTrack track = new StudyTrack(
                request.title(),
                request.description(),
                request.category(),
                request.targetCompletionDate(),
                request.status()
        );

        if (request.steps() != null && !request.steps().isEmpty()) {
            for (int i = 0; i < request.steps().size(); i++) {
                StudyTrackStepRequest stepReq = request.steps().get(i);
                Note note = null;
                if (stepReq.noteId() != null) {
                    note = findNote(stepReq.noteId());
                }
                int order = stepReq.stepOrder() != null ? stepReq.stepOrder() : (i + 1);
                StudyTrackStep step = new StudyTrackStep(
                        track,
                        order,
                        stepReq.title(),
                        stepReq.description(),
                        stepReq.resourceUrl(),
                        note
                );
                if (Boolean.TRUE.equals(stepReq.completed())) {
                    step.setCompleted(true);
                }
                track.getSteps().add(step);
            }
        }

        recalculateStatus(track);
        StudyTrack saved = studyTrackRepository.save(track);
        return toResponse(saved);
    }

    public StudyTrackResponse update(Long id, StudyTrackRequest request) {
        StudyTrack track = studyTrackRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Trilha de estudo não encontrada com id: " + id));

        track.setTitle(request.title());
        track.setDescription(request.description());
        if (request.category() != null) {
            track.setCategory(request.category());
        }
        track.setTargetCompletionDate(request.targetCompletionDate());
        if (request.status() != null) {
            track.setStatus(request.status());
        }

        return toResponse(track);
    }

    public StudyTrackResponse addStep(Long trackId, StudyTrackStepRequest request) {
        StudyTrack track = studyTrackRepository.findById(trackId)
                .orElseThrow(() -> new ResourceNotFoundException("Trilha de estudo não encontrada com id: " + trackId));

        int nextOrder = track.getSteps().size() + 1;
        Note note = null;
        if (request.noteId() != null) {
            note = findNote(request.noteId());
        }

        StudyTrackStep step = new StudyTrackStep(
                track,
                request.stepOrder() != null ? request.stepOrder() : nextOrder,
                request.title(),
                request.description(),
                request.resourceUrl(),
                note
        );
        if (Boolean.TRUE.equals(request.completed())) {
            step.setCompleted(true);
        }

        track.getSteps().add(step);
        studyTrackStepRepository.save(step);

        recalculateStatus(track);
        return toResponse(track);
    }

    public StudyTrackResponse updateStep(Long trackId, Long stepId, StudyTrackStepRequest request) {
        StudyTrack track = studyTrackRepository.findById(trackId)
                .orElseThrow(() -> new ResourceNotFoundException("Trilha de estudo não encontrada com id: " + trackId));

        StudyTrackStep step = studyTrackStepRepository.findById(stepId)
                .filter(candidate -> candidate.getStudyTrack().getId().equals(trackId))
                .orElseThrow(() -> new ResourceNotFoundException("Etapa não encontrada com id: " + stepId));

        step.setTitle(request.title());
        step.setDescription(request.description());
        step.setResourceUrl(request.resourceUrl());
        if (request.stepOrder() != null) {
            step.setStepOrder(request.stepOrder());
        }

        if (request.noteId() != null) {
            Note note = findNote(request.noteId());
            step.setNote(note);
        } else {
            step.setNote(null);
        }

        if (request.completed() != null) {
            step.setCompleted(request.completed());
        }

        recalculateStatus(track);
        return toResponse(track);
    }

    public StudyTrackResponse toggleStep(Long trackId, Long stepId) {
        StudyTrack track = studyTrackRepository.findById(trackId)
                .orElseThrow(() -> new ResourceNotFoundException("Trilha de estudo não encontrada com id: " + trackId));

        StudyTrackStep step = studyTrackStepRepository.findById(stepId)
                .filter(candidate -> candidate.getStudyTrack().getId().equals(trackId))
                .orElseThrow(() -> new ResourceNotFoundException("Etapa não encontrada com id: " + stepId));

        step.setCompleted(!step.isCompleted());
        recalculateStatus(track);

        return toResponse(track);
    }

    public StudyTrackResponse deleteStep(Long trackId, Long stepId) {
        StudyTrack track = studyTrackRepository.findById(trackId)
                .orElseThrow(() -> new ResourceNotFoundException("Trilha de estudo não encontrada com id: " + trackId));

        StudyTrackStep step = studyTrackStepRepository.findById(stepId)
                .filter(candidate -> candidate.getStudyTrack().getId().equals(trackId))
                .orElseThrow(() -> new ResourceNotFoundException("Etapa não encontrada com id: " + stepId));

        track.getSteps().remove(step);
        studyTrackStepRepository.delete(step);

        recalculateStatus(track);
        return toResponse(track);
    }

    public void delete(Long id) {
        if (!studyTrackRepository.existsById(id)) {
            throw new ResourceNotFoundException("Trilha de estudo não encontrada com id: " + id);
        }
        studyTrackRepository.deleteById(id);
    }

    private Note findNote(Long id) {
        return noteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Nota não encontrada: " + id));
    }

    private void recalculateStatus(StudyTrack track) {
        List<StudyTrackStep> steps = track.getSteps();

        boolean allDone = !steps.isEmpty() && steps.stream().allMatch(StudyTrackStep::isCompleted);
        if (allDone && track.getStatus() != StudyTrackStatus.COMPLETED) {
            track.setStatus(StudyTrackStatus.COMPLETED);
        } else if (!allDone && track.getStatus() == StudyTrackStatus.COMPLETED) {
            track.setStatus(StudyTrackStatus.IN_PROGRESS);
        }
    }

    public StudyTrackResponse toResponse(StudyTrack track) {
        List<StudyTrackStepResponse> stepResponses = track.getSteps().stream()
                .map(s -> new StudyTrackStepResponse(
                        s.getId(),
                        track.getId(),
                        s.getStepOrder(),
                        s.getTitle(),
                        s.getDescription(),
                        s.getResourceUrl(),
                        s.getNote() != null ? s.getNote().getId() : null,
                        s.getNote() != null ? s.getNote().getTitle() : null,
                        s.isCompleted(),
                        s.getCompletedAt(),
                        s.getCreatedAt()
                ))
                .toList();

        int total = stepResponses.size();
        int completed = (int) stepResponses.stream().filter(StudyTrackStepResponse::completed).count();
        double progress = total > 0 ? Math.round(((double) completed / total) * 100.0) : 0.0;

        return new StudyTrackResponse(
                track.getId(),
                track.getTitle(),
                track.getDescription(),
                track.getCategory(),
                track.getTargetCompletionDate(),
                track.getStatus(),
                total,
                completed,
                progress,
                stepResponses,
                track.getCreatedAt(),
                track.getUpdatedAt()
        );
    }
}

