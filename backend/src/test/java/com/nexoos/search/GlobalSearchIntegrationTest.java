package com.nexoos.search;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.knowledge.dto.CreateTaskFromNoteRequest;
import com.nexoos.knowledge.dto.NoteRequest;
import com.nexoos.tasks.dto.TaskRequest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(username = "eduardo", roles = {"ADMIN"})
class GlobalSearchIntegrationTest {

    @Autowired com.nexoos.search.service.GlobalSearchService search;
    @Autowired com.nexoos.devpilot.service.DevProjectService devProjects;
    @Autowired com.nexoos.devpilot.service.DevSessionService sessions;
    @Autowired com.nexoos.tasks.service.TaskService tasks;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void searchesDiaryAndLimitsEachCategory() {
        var project = devProjects.create(new com.nexoos.devpilot.dto.DevProjectRequest(
                "Diary project", null, null, null, null, null, null, null));
        var session = sessions.create(new com.nexoos.devpilot.dto.DevSessionRequest(project.id(),
                java.time.LocalDate.now(), 30, "unique-diary-regression", "Challenge", "Next"));
        var result = search.search("unique-diary-regression");
        org.assertj.core.api.Assertions.assertThat(result.allResults()).anySatisfy(item -> {
            org.assertj.core.api.Assertions.assertThat(item.id()).isEqualTo(session.id());
            org.assertj.core.api.Assertions.assertThat(item.targetTab()).isEqualTo("dev_diary");
        });
        for (int i = 0; i < 30; i++) tasks.create(new TaskRequest("limit-regression " + i,
                "x".repeat(500), null, null, null, null, null));
        var limited = search.search("limit-regression");
        org.assertj.core.api.Assertions.assertThat(limited.allResults()).hasSize(25)
                .allSatisfy(item -> org.assertj.core.api.Assertions.assertThat(item.snippet().length()).isLessThanOrEqualTo(143));
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> search.search("x".repeat(201)))
                .isInstanceOf(com.nexoos.common.exception.BusinessException.class);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Pesquisa Global: Deve buscar em todas as entidades e agrupar resultados por tipo")
    void testGlobalSearchAcrossEntities() throws Exception {
        // Criar uma nota para pesquisar
        NoteRequest noteReq = new NoteRequest(
                "Pesquisa Global Unificada",
                "Conteúdo sobre como integrar todas as tabelas em um único command palette",
                false,
                false,
                List.of("busca", "integracao"),
                List.of()
        );

        mockMvc.perform(post("/api/notes")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(noteReq)))
                .andExpect(status().isCreated());

        // Criar tarefa para pesquisar
        TaskRequest taskReq = new TaskRequest(
                "Testar endpoint de pesquisa global",
                "Verificar se o retorno agrupa notas, tarefas e projetos",
                null,
                null,
                null,
                null,
                null
        );

        mockMvc.perform(post("/api/tasks")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(taskReq)))
                .andExpect(status().isCreated());

        // Executar pesquisa global
        mockMvc.perform(get("/api/search")
                        .param("q", "pesquisa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalHits", greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.data.groups.NOTE", notNullValue()))
                .andExpect(jsonPath("$.data.groups.TASK", notNullValue()));
    }

    @Test
    @DisplayName("Integração Nota -> Tarefa: Deve criar tarefa a partir de nota preservando contexto")
    void testCreateTaskFromNote() throws Exception {
        NoteRequest noteReq = new NoteRequest(
                "Decisões de Design do NexoOS",
                "Precisamos configurar o tema dark com fonte Geist Sans e acento Electric Lime.",
                true,
                false,
                List.of("design"),
                List.of()
        );

        MvcResult noteResult = mockMvc.perform(post("/api/notes")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(noteReq)))
                .andExpect(status().isCreated())
                .andReturn();

        long noteId = objectMapper.readTree(noteResult.getResponse().getContentAsString()).get("data").get("id").asLong();

        CreateTaskFromNoteRequest taskFromNoteReq = new CreateTaskFromNoteRequest(
                "Ajustar tokens de design dark terminal",
                null,
                null,
                null,
                null
        );

        // Criar tarefa a partir da nota
        MvcResult taskResult = mockMvc.perform(post("/api/notes/" + noteId + "/create-task")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(taskFromNoteReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title", is("Ajustar tokens de design dark terminal")))
                .andExpect(jsonPath("$.data.description", containsString("Decisões de Design do NexoOS")))
                .andReturn();

        long taskId = objectMapper.readTree(taskResult.getResponse().getContentAsString()).get("data").get("id").asLong();

        // Verificar que a nota agora possui relação com a tarefa criada
        mockMvc.perform(get("/api/notes/" + noteId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.relations", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.relations[0].targetType", is("TASK")))
                .andExpect(jsonPath("$.data.relations[0].targetId", is((int) taskId)));
    }
}

