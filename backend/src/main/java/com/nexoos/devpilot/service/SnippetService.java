package com.nexoos.devpilot.service;

import com.nexoos.common.exception.ResourceNotFoundException;
import com.nexoos.devpilot.dto.SnippetRequest;
import com.nexoos.devpilot.dto.SnippetResponse;
import com.nexoos.devpilot.model.DevProject;
import com.nexoos.devpilot.model.Snippet;
import com.nexoos.devpilot.repository.DevProjectRepository;
import com.nexoos.devpilot.repository.SnippetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class SnippetService {

    private final SnippetRepository snippetRepository;
    private final DevProjectRepository devProjectRepository;

    public SnippetService(SnippetRepository snippetRepository, DevProjectRepository devProjectRepository) {
        this.snippetRepository = snippetRepository;
        this.devProjectRepository = devProjectRepository;
    }

    @Transactional(readOnly = true)
    public List<SnippetResponse> list(String language, Long devProjectId, String query) {
        String cleanLang = (language != null && !language.trim().isEmpty()) ? language.trim() : null;
        String cleanQuery = (query != null && !query.trim().isEmpty()) ? query.trim() : null;
        List<Snippet> snippets = snippetRepository.search(cleanLang, devProjectId, cleanQuery);
        return snippets.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public SnippetResponse getById(Long id) {
        Snippet snippet = snippetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Snippet não encontrado com id: " + id));
        return toResponse(snippet);
    }

    public SnippetResponse create(SnippetRequest request) {
        DevProject devProject = null;
        if (request.devProjectId() != null) {
            devProject = devProjectRepository.findById(request.devProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + request.devProjectId()));
        }

        Snippet snippet = new Snippet(
                request.title(),
                request.description(),
                request.language(),
                request.codeContent(),
                request.tags(),
                devProject
        );

        Snippet saved = snippetRepository.save(snippet);
        return toResponse(saved);
    }

    public SnippetResponse update(Long id, SnippetRequest request) {
        Snippet snippet = snippetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Snippet não encontrado com id: " + id));

        snippet.setTitle(request.title());
        snippet.setDescription(request.description());
        snippet.setLanguage(request.language());
        snippet.setCodeContent(request.codeContent());
        snippet.setTags(request.tags());

        if (request.devProjectId() != null) {
            DevProject devProject = devProjectRepository.findById(request.devProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Projeto de desenvolvimento não encontrado com id: " + request.devProjectId()));
            snippet.setDevProject(devProject);
        } else {
            snippet.setDevProject(null);
        }

        return toResponse(snippet);
    }

    public void delete(Long id) {
        if (!snippetRepository.existsById(id)) {
            throw new ResourceNotFoundException("Snippet não encontrado com id: " + id);
        }
        snippetRepository.deleteById(id);
    }

    public SnippetResponse toResponse(Snippet snippet) {
        Long devProjectId = snippet.getDevProject() != null ? snippet.getDevProject().getId() : null;
        String devProjectName = snippet.getDevProject() != null ? snippet.getDevProject().getName() : null;

        return new SnippetResponse(
                snippet.getId(),
                snippet.getTitle(),
                snippet.getDescription(),
                snippet.getLanguage(),
                snippet.getCodeContent(),
                snippet.getTags(),
                devProjectId,
                devProjectName,
                snippet.getCreatedAt(),
                snippet.getUpdatedAt()
        );
    }
}

