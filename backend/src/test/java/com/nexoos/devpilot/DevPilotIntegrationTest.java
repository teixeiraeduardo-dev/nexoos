package com.nexoos.devpilot;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.devpilot.dto.*;
import com.nexoos.devpilot.model.DevProjectStatus;
import com.nexoos.devpilot.model.StudyTrackStatus;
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
class DevPilotIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("DevProjects: Criar, listar, atualizar e filtrar projetos de desenvolvimento")
    void testDevProjectsLifecycle() throws Exception {
        DevProjectRequest req = new DevProjectRequest(
                "NexoOS Core",
                "Sistema pessoal de produtividade e apoio dev",
                "Java, TypeScript",
                "Spring Boot, React, Vite, PostgreSQL",
                "https://github.com/user/nexoos",
                "C:/PROJETOS/NexoOS",
                DevProjectStatus.ACTIVE,
                null
        );

        MvcResult result = mockMvc.perform(post("/api/dev/projects")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name", is("NexoOS Core")))
                .andExpect(jsonPath("$.data.stack", containsString("Spring Boot")))
                .andReturn();

        DevProjectResponse created = objectMapper.readValue(
                objectMapper.readTree(result.getResponse().getContentAsString()).get("data").toString(),
                DevProjectResponse.class
        );

        // Listar e filtrar
        mockMvc.perform(get("/api/dev/projects")
                        .param("status", "ACTIVE")
                        .param("query", "NexoOS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].name", is("NexoOS Core")));

        // Atualizar
        DevProjectRequest updateReq = new DevProjectRequest(
                "NexoOS Super Core",
                "Sistema pessoal com Second Brain e DevPilot",
                "Java 23, TypeScript",
                "Spring Boot 3, React 19, PostgreSQL",
                "https://github.com/user/nexoos",
                "C:/PROJETOS/NexoOS",
                DevProjectStatus.ACTIVE,
                null
        );

        mockMvc.perform(put("/api/dev/projects/" + created.id())
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name", is("NexoOS Super Core")));
    }

    @Test
    @DisplayName("DevSessions (Diário): Registrar sessão de dev, listar e buscar no histórico")
    void testDevSessionsLifecycle() throws Exception {
        // Cria projeto para associar a sessão
        DevProjectRequest projReq = new DevProjectRequest(
                "Projeto Sessões",
                "Projeto para teste de diário",
                "Kotlin",
                "Micronaut",
                null,
                null,
                DevProjectStatus.ACTIVE,
                null
        );

        MvcResult projResult = mockMvc.perform(post("/api/dev/projects")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(projReq)))
                .andExpect(status().isCreated())
                .andReturn();

        DevProjectResponse proj = objectMapper.readValue(
                objectMapper.readTree(projResult.getResponse().getContentAsString()).get("data").toString(),
                DevProjectResponse.class
        );

        DevSessionRequest sessionReq = new DevSessionRequest(
                proj.id(),
                LocalDate.now(),
                90,
                "Implementação dos endpoints do DevPilot e integração JPA",
                "Mapeamento bidirecional e cascading",
                "Construir os testes de integração e views no frontend"
        );

        mockMvc.perform(post("/api/dev/sessions")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sessionReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.activitySummary", containsString("DevPilot")))
                .andExpect(jsonPath("$.data.durationMinutes", is(90)));

        // Buscar diário
        mockMvc.perform(get("/api/dev/sessions")
                        .param("devProjectId", proj.id().toString())
                        .param("query", "JPA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))));
    }

    @Test
    @DisplayName("Snippets: Criar snippet, filtrar por linguagem e busca textual")
    void testSnippetsLifecycle() throws Exception {
        SnippetRequest req = new SnippetRequest(
                "Regex validação de CPF",
                "Expressão regular para validar formato de CPF com pontuação",
                "typescript",
                "export const cpfRegex = /^\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}$/;",
                "regex, validation, utils",
                null
        );

        mockMvc.perform(post("/api/dev/snippets")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title", is("Regex validação de CPF")))
                .andExpect(jsonPath("$.data.language", is("typescript")));

        // Buscar por linguagem e tag
        mockMvc.perform(get("/api/dev/snippets")
                        .param("language", "typescript")
                        .param("query", "CPF"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].codeContent", containsString("cpfRegex")));
    }

    @Test
    @DisplayName("ErrorSolutions: Registrar erro, alternar verificação e pesquisar por stack/causa")
    void testErrorSolutionsLifecycle() throws Exception {
        ErrorSolutionRequest req = new ErrorSolutionRequest(
                "PSQLException: relation does not exist",
                "org.postgresql.util.PSQLException: ERROR: relation 'dev_projects' does not exist",
                "org.postgresql.core.v3.QueryExecutorImpl.receiveErrorResponse...",
                "sql",
                "PostgreSQL / Flyway",
                "A migração V4 não foi executada no banco antes de rodar o backend",
                "Executar mvn flyway:migrate ou reiniciar a aplicação para rodar o migration runner",
                true,
                null
        );

        MvcResult result = mockMvc.perform(post("/api/dev/errors")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.errorTitle", containsString("PSQLException")))
                .andExpect(jsonPath("$.data.isVerified", is(true)))
                .andReturn();

        ErrorSolutionResponse created = objectMapper.readValue(
                objectMapper.readTree(result.getResponse().getContentAsString()).get("data").toString(),
                ErrorSolutionResponse.class
        );

        // Alternar verificação
        mockMvc.perform(patch("/api/dev/errors/" + created.id() + "/verify")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isVerified", is(false)));

        // Buscar por tecnologia
        mockMvc.perform(get("/api/dev/errors")
                        .param("technology", "PostgreSQL")
                        .param("query", "Flyway"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))));
    }

    @Test
    @DisplayName("StudyTracks: Criar trilha com etapas, marcar etapa concluída e calcular progresso")
    void testStudyTracksLifecycle() throws Exception {
        StudyTrackStepRequest step1 = new StudyTrackStepRequest(
                null, 1, "Conceitos Fundamentais de Rust", "Ownership e Borrowing", "https://doc.rust-lang.org/book/", null, true
        );
        StudyTrackStepRequest step2 = new StudyTrackStepRequest(
                null, 2, "Trabalhando com Estruturas e Enums", "Pattern Matching e Option/Result", "https://doc.rust-lang.org/book/ch06-00-enums.html", null, false
        );

        StudyTrackRequest trackReq = new StudyTrackRequest(
                "Aprender Rust para Desenvolvimento de Ferramentas",
                "Trilha para dominar sistemas e CLI tools com Rust",
                "Linguagens",
                LocalDate.now().plusMonths(2),
                StudyTrackStatus.IN_PROGRESS,
                List.of(step1, step2)
        );

        MvcResult result = mockMvc.perform(post("/api/dev/study-tracks")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(trackReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title", is("Aprender Rust para Desenvolvimento de Ferramentas")))
                .andExpect(jsonPath("$.data.totalSteps", is(2)))
                .andExpect(jsonPath("$.data.completedSteps", is(1)))
                .andExpect(jsonPath("$.data.progressPercentage", is(50.0)))
                .andReturn();

        StudyTrackResponse track = objectMapper.readValue(
                objectMapper.readTree(result.getResponse().getContentAsString()).get("data").toString(),
                StudyTrackResponse.class
        );

        Long step2Id = track.steps().get(1).id();

        // Concluir step 2 via toggle
        mockMvc.perform(patch("/api/dev/study-tracks/" + track.id() + "/steps/" + step2Id + "/toggle")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.completedSteps", is(2)))
                .andExpect(jsonPath("$.data.progressPercentage", is(100.0)))
                .andExpect(jsonPath("$.data.status", is("COMPLETED")));
    }
}

