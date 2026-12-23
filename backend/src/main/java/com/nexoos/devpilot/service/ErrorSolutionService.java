package com.nexoos.devpilot.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.devpilot.dto.ErrorSolutionRequest;
import com.nexoos.devpilot.dto.ErrorSolutionResponse;
import com.nexoos.devpilot.model.DevProject;
import com.nexoos.devpilot.model.ErrorSolution;
import com.nexoos.devpilot.repository.DevProjectRepository;
import com.nexoos.devpilot.repository.ErrorSolutionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ErrorSolutionService {

    private final ErrorSolutionRepository errorSolutionRepository;
    private final DevProjectRepository devProjectRepository;

    public ErrorSolutionService(ErrorSolutionRepository errorSolutionRepository, DevProjectRepository devProjectRepository) {
        this.errorSolutionRepository = errorSolutionRepository;
        this.devProjectRepository = devProjectRepository;
    }

    @Transactional(readOnly = true)
    public List<ErrorSolutionResponse> list(String technology, String language, Boolean isVerified, Long devProjectId, String query) {
        String cleanTech = (technology != null && !technology.trim().isEmpty()) ? technology.trim() : null;
        String cleanLang = (language != null && !language.trim().isEmpty()) ? language.trim() : null;
        String cleanQuery = (query != null && !query.trim().isEmpty()) ? query.trim() : null;
        List<ErrorSolution> list = errorSolutionRepository.search(cleanTech, cleanLang, isVerified, devProjectId, cleanQuery);
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ErrorSolutionResponse getById(Long id) {
        ErrorSolution errorSolution = errorSolutionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de erro e solução não encontrado com id: " + id));
        return toResponse(errorSolution);
    }

    public ErrorSolutionResponse create(ErrorSolutionRequest request) {
        DevProject devProject = null;
        if (request.devProjectId() != null) {
            devProject = devProjectRepository.findById(request.devProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + request.devProjectId()));
        }

        ErrorSolution errorSolution = new ErrorSolution(
                request.errorTitle(),
                request.errorMessage(),
                request.stackTrace(),
                request.language(),
                request.technology(),
                request.rootCause(),
                request.solution(),
                request.isVerified() != null ? request.isVerified() : true,
                devProject
        );

        ErrorSolution saved = errorSolutionRepository.save(errorSolution);
        return toResponse(saved);
    }

    public ErrorSolutionResponse update(Long id, ErrorSolutionRequest request) {
        ErrorSolution errorSolution = errorSolutionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de erro e solução não encontrado com id: " + id));

        errorSolution.setErrorTitle(request.errorTitle());
        errorSolution.setErrorMessage(request.errorMessage());
        errorSolution.setStackTrace(request.stackTrace());
        errorSolution.setLanguage(request.language());
        errorSolution.setTechnology(request.technology());
        errorSolution.setRootCause(request.rootCause());
        errorSolution.setSolution(request.solution());
        if (request.isVerified() != null) {
            errorSolution.setVerified(request.isVerified());
        }

        if (request.devProjectId() != null) {
            DevProject devProject = devProjectRepository.findById(request.devProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + request.devProjectId()));
            errorSolution.setDevProject(devProject);
        } else {
            errorSolution.setDevProject(null);
        }

        return toResponse(errorSolution);
    }

    public ErrorSolutionResponse toggleVerified(Long id) {
        ErrorSolution errorSolution = errorSolutionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Registro de erro e solução não encontrado com id: " + id));
        errorSolution.setVerified(!errorSolution.isVerified());
        return toResponse(errorSolution);
    }

    public void delete(Long id) {
        if (!errorSolutionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Registro de erro e solução não encontrado com id: " + id);
        }
        errorSolutionRepository.deleteById(id);
    }

    public ErrorSolutionResponse toResponse(ErrorSolution errorSolution) {
        Long devProjectId = errorSolution.getDevProject() != null ? errorSolution.getDevProject().getId() : null;
        String devProjectName = errorSolution.getDevProject() != null ? errorSolution.getDevProject().getName() : null;

        return new ErrorSolutionResponse(
                errorSolution.getId(),
                errorSolution.getErrorTitle(),
                errorSolution.getErrorMessage(),
                errorSolution.getStackTrace(),
                errorSolution.getLanguage(),
                errorSolution.getTechnology(),
                errorSolution.getRootCause(),
                errorSolution.getSolution(),
                errorSolution.isVerified(),
                devProjectId,
                devProjectName,
                errorSolution.getCreatedAt(),
                errorSolution.getUpdatedAt()
        );
    }
}

