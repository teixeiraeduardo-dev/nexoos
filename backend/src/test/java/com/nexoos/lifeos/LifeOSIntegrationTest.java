package com.nexoos.lifeos;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.common.model.*;
import com.nexoos.dashboard.dto.WeeklyReviewRequest;
import com.nexoos.goals.dto.GoalMilestoneRequest;
import com.nexoos.goals.dto.GoalRequest;
import com.nexoos.habits.dto.HabitRequest;
import com.nexoos.projects.dto.MilestoneRequest;
import com.nexoos.projects.dto.ProjectRequest;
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

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(username = "eduardo", roles = {"ADMIN"})
class LifeOSIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("Tarefas: Deve criar, listar com filtros, alternar conclusão e deletar")
    void shouldPerformTaskCrudAndToggle() throws Exception {
        TaskRequest req = new TaskRequest(
                "Configurar PostgreSQL 18",
                "Garantir migrações Flyway executadas",
                TaskStatus.PENDING,
                Priority.HIGH,
                LocalDate.now().plusDays(2),
                null,
                null
        );

        // 1. Criar tarefa
        MvcResult createResult = mockMvc.perform(post("/api/tasks")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title", is("Configurar PostgreSQL 18")))
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andExpect(jsonPath("$.data.priority", is("HIGH")))
                .andReturn();

        Number taskId = com.jayway.jsonpath.JsonPath.read(createResult.getResponse().getContentAsString(), "$.data.id");

        // 2. Listar tarefas
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))));

        // 3. Alternar conclusão (toggleComplete)
        mockMvc.perform(patch("/api/tasks/" + taskId + "/toggle")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("COMPLETED")))
                .andExpect(jsonPath("$.data.completedAt", notNullValue()));

        // 4. Alternar novamente (reabrir para PENDING)
        mockMvc.perform(patch("/api/tasks/" + taskId + "/toggle")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andExpect(jsonPath("$.data.completedAt", nullValue()));

        // 5. Excluir tarefa
        mockMvc.perform(delete("/api/tasks/" + taskId)
                        .with(csrf()))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Projetos: Deve criar projeto, adicionar marcos, alternar conclusão e calcular progresso")
    void shouldManageProjectsAndMilestonesWithProgress() throws Exception {
        ProjectRequest projReq = new ProjectRequest(
                "NexoOS Core",
                "Sistema pessoal de produtividade e desenvolvimento",
                "DEV",
                ProjectStatus.ACTIVE,
                Priority.URGENT,
                LocalDate.now(),
                LocalDate.now().plusMonths(3),
                "https://github.com/user/nexoos",
                "c:\\PROJETOS\\NexoOS"
        );

        // 1. Criar projeto
        MvcResult projResult = mockMvc.perform(post("/api/projects")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(projReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name", is("NexoOS Core")))
                .andExpect(jsonPath("$.data.progressPercent", is(0.0)))
                .andReturn();

        Number projectId = com.jayway.jsonpath.JsonPath.read(projResult.getResponse().getContentAsString(), "$.data.id");

        // 2. Adicionar 2 marcos
        MilestoneRequest m1 = new MilestoneRequest("Fase 1 - Fundação", LocalDate.now().plusDays(7));
        MilestoneRequest m2 = new MilestoneRequest("Fase 2 - LifeOS", LocalDate.now().plusDays(14));

        MvcResult m1Result = mockMvc.perform(post("/api/projects/" + projectId + "/milestones")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(m1)))
                .andExpect(status().isCreated())
                .andReturn();

        Number m1Id = com.jayway.jsonpath.JsonPath.read(m1Result.getResponse().getContentAsString(), "$.data.id");

        mockMvc.perform(post("/api/projects/" + projectId + "/milestones")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(m2)))
                .andExpect(status().isCreated());

        // 3. Concluir marco 1 -> progresso deve ir para 50%
        mockMvc.perform(patch("/api/projects/" + projectId + "/milestones/" + m1Id + "/toggle")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.completed", is(true)));

        mockMvc.perform(get("/api/projects/" + projectId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.progressPercent", is(50.0)))
                .andExpect(jsonPath("$.data.totalMilestones", is(2)))
                .andExpect(jsonPath("$.data.completedMilestones", is(1)));
    }

    @Test
    @DisplayName("Objetivos: Deve criar objetivo, marcos e calcular progresso percentual")
    void shouldManageGoalsAndMilestones() throws Exception {
        GoalRequest goalReq = new GoalRequest(
                "Dominar Arquitetura Limpa e Java 27",
                "Alcançar excelência técnica e portfólio de alto nível",
                GoalHorizon.MEDIUM_TERM,
                GoalStatus.IN_PROGRESS,
                LocalDate.now().plusMonths(6)
        );

        MvcResult goalResult = mockMvc.perform(post("/api/goals")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(goalReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title", is("Dominar Arquitetura Limpa e Java 27")))
                .andReturn();

        Number goalId = com.jayway.jsonpath.JsonPath.read(goalResult.getResponse().getContentAsString(), "$.data.id");

        GoalMilestoneRequest gm = new GoalMilestoneRequest("Certificação e Sistema Concluído", LocalDate.now().plusMonths(3));
        MvcResult gmResult = mockMvc.perform(post("/api/goals/" + goalId + "/milestones")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(gm)))
                .andExpect(status().isCreated())
                .andReturn();

        Number gmId = com.jayway.jsonpath.JsonPath.read(gmResult.getResponse().getContentAsString(), "$.data.id");

        mockMvc.perform(patch("/api/goals/" + goalId + "/milestones/" + gmId + "/toggle")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.completed", is(true)));

        mockMvc.perform(get("/api/goals/" + goalId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.progressPercent", is(100.0)));
    }

    @Test
    @DisplayName("Hábitos: Deve criar hábito, realizar check-in e calcular streaks")
    void shouldManageHabitsAndStreaks() throws Exception {
        HabitRequest habitReq = new HabitRequest(
                "Leitura Técnica Diária",
                "30 minutos de livros de arquitetura de software",
                HabitFrequency.DAILY,
                7,
                "#bbf43c"
        );

        MvcResult habitResult = mockMvc.perform(post("/api/habits")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(habitReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name", is("Leitura Técnica Diária")))
                .andReturn();

        Number habitId = com.jayway.jsonpath.JsonPath.read(habitResult.getResponse().getContentAsString(), "$.data.id");
        String today = LocalDate.now().toString();

        // Check-in de hoje
        mockMvc.perform(post("/api/habits/" + habitId + "/toggle/" + today)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.completed", is(true)));

        // Verificar hábito ativo com streak atualizado
        mockMvc.perform(get("/api/habits/" + habitId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.currentStreak", is(1)));
    }

    @Test
    @DisplayName("Dashboard: Deve retornar KPIs agregados com consistência numérica")
    void shouldFetchConsolidatedDashboardKpis() throws Exception {
        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalTasks", notNullValue()))
                .andExpect(jsonPath("$.data.activeProjects", notNullValue()))
                .andExpect(jsonPath("$.data.inProgressGoals", notNullValue()))
                .andExpect(jsonPath("$.data.activeHabits", notNullValue()))
                .andExpect(jsonPath("$.data.upcomingTasks", notNullValue()))
                .andExpect(jsonPath("$.data.overdueTasksList", notNullValue()));
    }

    @Test
    @DisplayName("Revisão Semanal: Deve criar e resgatar revisão da semana corrente")
    void shouldCreateAndFetchWeeklyReview() throws Exception {
        LocalDate currentWeekStart = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate currentWeekEnd = currentWeekStart.plusDays(6);

        WeeklyReviewRequest reviewReq = new WeeklyReviewRequest(
                currentWeekStart,
                currentWeekEnd,
                "Semana produtiva com entrega da fundação do NexoOS.",
                "Java 27 e arquitetura limpa oferecem performance incrível.",
                "Configuração inicial de segurança e CSRF requer cuidado.",
                "Iniciar frontend com módulos de tarefas e hábitos."
        );

        mockMvc.perform(post("/api/weekly-reviews")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reviewReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.summary", containsString("Semana produtiva")));

        // Buscar current week
        mockMvc.perform(get("/api/weekly-reviews/current"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.summary", containsString("Semana produtiva")));
    }
}
