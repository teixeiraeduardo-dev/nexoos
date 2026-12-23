package com.nexoos.devpilot.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.devpilot.dto.DevSessionRequest;
import com.nexoos.devpilot.dto.DevSessionResponse;
import com.nexoos.devpilot.model.DevProject;
import com.nexoos.devpilot.model.DevSession;
import com.nexoos.devpilot.repository.DevProjectRepository;
import com.nexoos.devpilot.repository.DevSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DevSessionService {

    private final DevSessionRepository devSessionRepository;
    private final DevProjectRepository devProjectRepository;

    public DevSessionService(DevSessionRepository devSessionRepository, DevProjectRepository devProjectRepository) {
        this.devSessionRepository = devSessionRepository;
        this.devProjectRepository = devProjectRepository;
    }

    @Transactional(readOnly = true)
    public List<DevSessionResponse> list(Long devProjectId, String query) {
        String cleanQuery = (query != null && !query.trim().isEmpty()) ? query.trim() : null;
        List<DevSession> sessions = devSessionRepository.search(devProjectId, cleanQuery);
        return sessions.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DevSessionResponse getById(Long id) {
        DevSession session = devSessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão de desenvolvimento não encontrada com id: " + id));
        return toResponse(session);
    }

    public DevSessionResponse create(DevSessionRequest request) {
        DevProject devProject = devProjectRepository.findById(request.devProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + request.devProjectId()));

        DevSession session = new DevSession(
                devProject,
                request.sessionDate(),
                request.durationMinutes(),
                request.activitySummary(),
                request.challenges(),
                request.nextSteps()
        );

        DevSession saved = devSessionRepository.save(session);
        return toResponse(saved);
    }

    public DevSessionResponse update(Long id, DevSessionRequest request) {
        DevSession session = devSessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sessão de desenvolvimento não encontrada com id: " + id));

        if (!session.getDevProject().getId().equals(request.devProjectId())) {
            DevProject newDevProject = devProjectRepository.findById(request.devProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + request.devProjectId()));
            session.setDevProject(newDevProject);
        }

        session.setSessionDate(request.sessionDate());
        if (request.durationMinutes() != null) {
            session.setDurationMinutes(request.durationMinutes());
        }
        session.setActivitySummary(request.activitySummary());
        session.setChallenges(request.challenges());
        session.setNextSteps(request.nextSteps());

        return toResponse(session);
    }

    public void delete(Long id) {
        if (!devSessionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Sessão de desenvolvimento não encontrada com id: " + id);
        }
        devSessionRepository.deleteById(id);
    }

    public DevSessionResponse toResponse(DevSession session) {
        return new DevSessionResponse(
                session.getId(),
                session.getDevProject().getId(),
                session.getDevProject().getName(),
                session.getSessionDate(),
                session.getDurationMinutes(),
                session.getActivitySummary(),
                session.getChallenges(),
                session.getNextSteps(),
                session.getCreatedAt()
        );
    }
}

