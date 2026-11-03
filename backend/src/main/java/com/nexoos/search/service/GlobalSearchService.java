package com.nexoos.search.service;

import com.nexoos.devpilot.model.DevProject;
import com.nexoos.devpilot.model.ErrorSolution;
import com.nexoos.devpilot.model.Snippet;
import com.nexoos.devpilot.model.StudyTrack;
import com.nexoos.devpilot.repository.DevProjectRepository;
import com.nexoos.devpilot.repository.ErrorSolutionRepository;
import com.nexoos.devpilot.repository.SnippetRepository;
import com.nexoos.devpilot.repository.StudyTrackRepository;
import com.nexoos.goals.model.Goal;
import com.nexoos.goals.repository.GoalRepository;
import com.nexoos.habits.model.Habit;
import com.nexoos.habits.repository.HabitRepository;
import com.nexoos.knowledge.model.Note;
import com.nexoos.knowledge.repository.NoteRepository;
import com.nexoos.projects.model.Project;
import com.nexoos.projects.repository.ProjectRepository;
import com.nexoos.search.dto.GlobalSearchResponse;
import com.nexoos.search.dto.SearchResultItem;
import com.nexoos.search.dto.SearchResultType;
import com.nexoos.tasks.model.Task;
import com.nexoos.tasks.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class GlobalSearchService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final GoalRepository goalRepository;
    private final HabitRepository habitRepository;
    private final NoteRepository noteRepository;
    private final DevProjectRepository devProjectRepository;
    private final SnippetRepository snippetRepository;
    private final ErrorSolutionRepository errorSolutionRepository;
    private final StudyTrackRepository studyTrackRepository;

    public GlobalSearchService(
            TaskRepository taskRepository,
            ProjectRepository projectRepository,
            GoalRepository goalRepository,
            HabitRepository habitRepository,
            NoteRepository noteRepository,
            DevProjectRepository devProjectRepository,
            SnippetRepository snippetRepository,
            ErrorSolutionRepository errorSolutionRepository,
            StudyTrackRepository studyTrackRepository) {
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.goalRepository = goalRepository;
        this.habitRepository = habitRepository;
        this.noteRepository = noteRepository;
        this.devProjectRepository = devProjectRepository;
        this.snippetRepository = snippetRepository;
        this.errorSolutionRepository = errorSolutionRepository;
        this.studyTrackRepository = studyTrackRepository;
    }

    public GlobalSearchResponse search(String rawQuery) {
        if (rawQuery == null || rawQuery.trim().isEmpty()) {
            return new GlobalSearchResponse("", 0, Collections.emptyMap(), Collections.emptyList());
        }

        String query = rawQuery.trim();
        Map<SearchResultType, List<SearchResultItem>> groups = new LinkedHashMap<>();
        List<SearchResultItem> allResults = new ArrayList<>();

        // 1. Tarefas
        List<Task> tasks = taskRepository.searchTasks(null, null, null, null, query);
        if (!tasks.isEmpty()) {
            List<SearchResultItem> items = tasks.stream().map(t -> new SearchResultItem(
                    SearchResultType.TASK,
                    t.getId(),
                    t.getTitle(),
                    t.getDescription(),
                    "tasks",
                    Map.of("status", t.getStatus().name(), "priority", t.getPriority().name())
            )).toList();
            groups.put(SearchResultType.TASK, items);
            allResults.addAll(items);
        }

        // 2. Projetos
        List<Project> projects = projectRepository.searchProjects(null, null, query);
        if (!projects.isEmpty()) {
            List<SearchResultItem> items = projects.stream().map(p -> new SearchResultItem(
                    SearchResultType.PROJECT,
                    p.getId(),
                    p.getName(),
                    p.getDescription(),
                    "projects",
                    Map.of("status", p.getStatus().name(), "category", p.getCategory())
            )).toList();
            groups.put(SearchResultType.PROJECT, items);
            allResults.addAll(items);
        }

        // 3. Objetivos
        List<Goal> goals = goalRepository.searchGoals(query);
        if (!goals.isEmpty()) {
            List<SearchResultItem> items = goals.stream().map(g -> new SearchResultItem(
                    SearchResultType.GOAL,
                    g.getId(),
                    g.getTitle(),
                    g.getDescription(),
                    "goals",
                    Map.of("horizon", g.getHorizon().name(), "status", g.getStatus().name())
            )).toList();
            groups.put(SearchResultType.GOAL, items);
            allResults.addAll(items);
        }

        // 4. Hábitos
        List<Habit> habits = habitRepository.searchHabits(query);
        if (!habits.isEmpty()) {
            List<SearchResultItem> items = habits.stream().map(h -> new SearchResultItem(
                    SearchResultType.HABIT,
                    h.getId(),
                    h.getName(),
                    h.getDescription(),
                    "habits",
                    Map.of("frequency", h.getFrequency().name(), "active", String.valueOf(!h.isArchived()))
            )).toList();
            groups.put(SearchResultType.HABIT, items);
            allResults.addAll(items);
        }

        // 5. Notas & Conhecimento (Second Brain)
        List<Note> notes = noteRepository.searchByTextAndArchived(query, false);
        if (!notes.isEmpty()) {
            List<SearchResultItem> items = notes.stream().map(n -> new SearchResultItem(
                    SearchResultType.NOTE,
                    n.getId(),
                    n.getTitle(),
                    extractSnippet(n.getContent()),
                    "notes",
                    Map.of("isFavorite", String.valueOf(n.isFavorite()))
            )).toList();
            groups.put(SearchResultType.NOTE, items);
            allResults.addAll(items);
        }

        // 6. Projetos de Código (DevPilot)
        List<DevProject> devProjects = devProjectRepository.search(null, query);
        if (!devProjects.isEmpty()) {
            List<SearchResultItem> items = devProjects.stream().map(dp -> new SearchResultItem(
                    SearchResultType.DEV_PROJECT,
                    dp.getId(),
                    dp.getName(),
                    dp.getDescription() != null ? dp.getDescription() : dp.getStack(),
                    "dev_projects",
                    Map.of("status", dp.getStatus().name())
            )).toList();
            groups.put(SearchResultType.DEV_PROJECT, items);
            allResults.addAll(items);
        }

        // 7. Snippets
        List<Snippet> snippets = snippetRepository.search(null, null, query);
        if (!snippets.isEmpty()) {
            List<SearchResultItem> items = snippets.stream().map(s -> new SearchResultItem(
                    SearchResultType.SNIPPET,
                    s.getId(),
                    s.getTitle(),
                    s.getCodeContent(),
                    "snippets",
                    Map.of("language", s.getLanguage())
            )).toList();
            groups.put(SearchResultType.SNIPPET, items);
            allResults.addAll(items);
        }

        // 8. Erros & Soluções
        List<ErrorSolution> errors = errorSolutionRepository.search(null, null, null, null, query);
        if (!errors.isEmpty()) {
            List<SearchResultItem> items = errors.stream().map(e -> new SearchResultItem(
                    SearchResultType.ERROR_SOLUTION,
                    e.getId(),
                    e.getErrorTitle(),
                    e.getSolution(),
                    "error_solutions",
                    Map.of("verified", String.valueOf(e.isVerified()))
            )).toList();
            groups.put(SearchResultType.ERROR_SOLUTION, items);
            allResults.addAll(items);
        }

        // 9. Trilhas de Estudo
        List<StudyTrack> tracks = studyTrackRepository.search(null, null, query);
        if (!tracks.isEmpty()) {
            List<SearchResultItem> items = tracks.stream().map(t -> new SearchResultItem(
                    SearchResultType.STUDY_TRACK,
                    t.getId(),
                    t.getTitle(),
                    t.getDescription(),
                    "study_tracks",
                    Map.of("status", t.getStatus().name(), "category", t.getCategory())
            )).toList();
            groups.put(SearchResultType.STUDY_TRACK, items);
            allResults.addAll(items);
        }

        return new GlobalSearchResponse(query, allResults.size(), groups, allResults);
    }

    private String extractSnippet(String content) {
        if (content == null || content.isEmpty()) return "";
        String clean = content.replaceAll("[#*`_-]", "").trim();
        return clean.length() > 140 ? clean.substring(0, 140) + "..." : clean;
    }

    public static String stripAccents(String s) {
        if (s == null) return null;
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }
}
