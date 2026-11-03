package com.nexoos.knowledge;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.common.model.Priority;
import com.nexoos.common.model.TaskStatus;
import com.nexoos.knowledge.dto.NoteRelationRequest;
import com.nexoos.knowledge.dto.NoteRequest;
import com.nexoos.knowledge.model.RelationTargetType;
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

import java.time.LocalDate;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(username = "eduardo", roles = {"ADMIN"})
class SecondBrainIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Notas: Deve criar nota com markdown e tags, listar, buscar por texto e tags")
    void shouldCreateListAndSearchNotes() throws Exception {
        NoteRequest req = new NoteRequest(
                "Guia de Arquitetura Limpa",
                "# Arquitetura Limpa\n\nPrincipais conceitos:\n- Entidades\n- Casos de Uso\n- Adaptadores de Interface",
                true,
                false,
                List.of("arquitetura", "java", "boas-praticas"),
                List.of()
        );

        // 1. Criar Nota
        MvcResult createResult = mockMvc.perform(post("/api/notes")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title", is("Guia de Arquitetura Limpa")))
                .andExpect(jsonPath("$.data.isFavorite", is(true)))
                .andExpect(jsonPath("$.data.tags", hasItems("arquitetura", "java", "boas-praticas")))
                .andReturn();

        Number noteId = com.jayway.jsonpath.JsonPath.read(createResult.getResponse().getContentAsString(), "$.data.id");

        // 2. Listar todas as notas ativas
        mockMvc.perform(get("/api/notes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))));

        // 3. Buscar por texto no conteúdo
        mockMvc.perform(get("/api/notes?query=Adaptadores"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].title", is("Guia de Arquitetura Limpa")));

        // 4. Buscar por tag
        mockMvc.perform(get("/api/notes?tag=arquitetura"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].title", is("Guia de Arquitetura Limpa")));

        // 5. Listar tags distintas
        mockMvc.perform(get("/api/notes/tags"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasItems("arquitetura", "java", "boas-praticas")));

        // 6. Alternar Favorito
        mockMvc.perform(patch("/api/notes/" + noteId + "/favorite")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isFavorite", is(false)));

        // 7. Alternar Arquivamento
        mockMvc.perform(patch("/api/notes/" + noteId + "/archive")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isArchived", is(true)));

        // Nota arquivada não deve aparecer na listagem padrão
        mockMvc.perform(get("/api/notes?query=Adaptadores"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        // Mas deve aparecer com isArchived=true
        mockMvc.perform(get("/api/notes?isArchived=true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].title", is("Guia de Arquitetura Limpa")));
    }

    @Test
    @DisplayName("Relações: Deve vincular nota a uma Tarefa e listar notas relacionadas")
    void shouldRelateNoteToTaskAndRetrieveIt() throws Exception {
        // Criar uma tarefa primeiro
        TaskRequest taskReq = new TaskRequest(
                "Estudar Domínio Rico",
                "Modelagem orientada a domínio",
                TaskStatus.PENDING,
                Priority.HIGH,
                LocalDate.now().plusDays(5),
                null,
                null
        );

        MvcResult taskResult = mockMvc.perform(post("/api/tasks")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(taskReq)))
                .andExpect(status().isCreated())
                .andReturn();

        Number taskId = com.jayway.jsonpath.JsonPath.read(taskResult.getResponse().getContentAsString(), "$.data.id");

        // Criar nota vinculada à tarefa
        NoteRequest noteReq = new NoteRequest(
                "Anotações de DDD",
                "Evitar modelos anêmicos. Métodos de negócio dentro das entidades.",
                false,
                false,
                List.of("ddd", "design"),
                List.of(new NoteRelationRequest(RelationTargetType.TASK, taskId.longValue()))
        );

        MvcResult noteResult = mockMvc.perform(post("/api/notes")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(noteReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.relations[0].targetType", is("TASK")))
                .andExpect(jsonPath("$.data.relations[0].targetTitle", is("Estudar Domínio Rico")))
                .andReturn();

        // Buscar notas relacionadas à tarefa
        mockMvc.perform(get("/api/notes/related?targetType=TASK&targetId=" + taskId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title", is("Anotações de DDD")));
    }

    @Test
    @DisplayName("Exportação: Deve exportar nota com cabeçalho Markdown e metadados")
    void shouldExportNoteAsMarkdownFile() throws Exception {
        NoteRequest req = new NoteRequest(
                "Configuração Docker Postgres",
                "Instruções para subir o PostgreSQL localmente via Docker.",
                false,
                false,
                List.of("docker", "database")
        );

        MvcResult noteResult = mockMvc.perform(post("/api/notes")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();

        Number noteId = com.jayway.jsonpath.JsonPath.read(noteResult.getResponse().getContentAsString(), "$.data.id");

        // Exportar markdown
        mockMvc.perform(get("/api/notes/" + noteId + "/export"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("attachment; filename=\"configura__o_docker_postgres.md\"")))
                .andExpect(content().string(containsString("title: \"Configuração Docker Postgres\"")))
                .andExpect(content().string(containsString("tags:")))
                .andExpect(content().string(containsString("# Configuração Docker Postgres")));
    }
}
