package com.nexoos.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.security.dto.LoginRequest;
import com.nexoos.security.dto.SetupRequest;
import com.nexoos.security.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthFlowIntegrationTest {

    @Test
    void rejectsMissingCsrfAndOversizedPassword() throws Exception {
        for (String endpoint : new String[]{"setup", "login", "logout"}) {
            mockMvc.perform(post("/api/auth/" + endpoint).contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isForbidden());
        }
        mockMvc.perform(post("/api/auth/setup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new SetupRequest("admin", "Admin", "á".repeat(40)))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void acceptsEmailAsIdentifierAndRejectsMalformedOnes() throws Exception {
        for (String invalid : new String[]{"pessoa@", "pessoa@exemplo", "@exemplo.com", "pessoa exemplo@a.com"}) {
            mockMvc.perform(post("/api/auth/setup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(new SetupRequest(invalid, "Pessoa", testPassword))))
                    .andExpect(status().isBadRequest());
        }
        mockMvc.perform(post("/api/auth/setup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new SetupRequest("Pessoa+nexo@exemplo.com.br", "Pessoa", testPassword))))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.username", is("pessoa+nexo@exemplo.com.br")));
        mockMvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new LoginRequest("PESSOA+nexo@exemplo.com.br", testPassword))))
                .andExpect(status().isOk());
    }

    @Test
    void rotatesExistingSessionAndClearsLogoutCookie() throws Exception {
        MockHttpSession session = new MockHttpSession();
        String oldId = session.getId();
        mockMvc.perform(post("/api/auth/setup").with(csrf()).session(session).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(new SetupRequest("admin", "Admin", testPassword))))
                .andExpect(status().isCreated());
        org.assertj.core.api.Assertions.assertThat(session.getId()).isNotEqualTo(oldId);
        var logout = mockMvc.perform(post("/api/auth/logout").with(csrf()).session(session))
                .andExpect(status().isOk()).andReturn();
        org.assertj.core.api.Assertions.assertThat(session.isInvalid()).isTrue();
        org.assertj.core.api.Assertions.assertThat(logout.getResponse().getHeaders("Set-Cookie"))
                .anySatisfy(cookie -> org.assertj.core.api.Assertions.assertThat(cookie).contains("NEXOOS_SESSION=", "Max-Age=0"));
    }

    @Test
    void acceptsOnlyOneOfTwoConcurrentAccountsWithTheSameEmail() throws Exception {
        var start = new java.util.concurrent.CountDownLatch(1);
        try (var executor = java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var attempts = java.util.stream.IntStream.range(0, 2).mapToObj(index -> executor.submit(() -> {
                start.await();
                return mockMvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new SetupRequest("mesma@exemplo.com", "Admin", testPassword))))
                        .andReturn().getResponse().getStatus();
            })).toList();
            start.countDown();
            var statuses = java.util.List.of(attempts.get(0).get(), attempts.get(1).get());
            org.assertj.core.api.Assertions.assertThat(statuses.stream().filter(code -> code == 201).count()).isEqualTo(1);
            org.assertj.core.api.Assertions.assertThat(statuses).allMatch(code -> code == 201 || code == 400 || code == 409);
            org.assertj.core.api.Assertions.assertThat(userRepository.count()).isEqualTo(1);
        }
    }

    private final String testPassword = java.util.UUID.randomUUID().toString();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("Deve reportar não configurado quando não há usuários no sistema")
    void shouldReportNotConfiguredWhenNoUserExists() throws Exception {
        mockMvc.perform(get("/api/auth/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.configured", is(false)))
                .andExpect(jsonPath("$.data.authenticated", is(false)));
    }

    @Test
    @DisplayName("Cria várias contas e recusa e-mail repetido")
    void createsSeveralAccountsAndRejectsRepeatedEmail() throws Exception {
        SetupRequest setupReq = new SetupRequest("eduardo", "Eduardo Dev", testPassword);

        // 1. Setup inicial do primeiro usuário
        MvcResult setupResult = mockMvc.perform(post("/api/auth/setup").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(setupReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.username", is("eduardo")))
                .andExpect(jsonPath("$.data.displayName", is("Eduardo Dev")))
                .andExpect(jsonPath("$.data.role", is("ROLE_ADMIN")))
                .andReturn();

        MockHttpSession session = (MockHttpSession) setupResult.getRequest().getSession();

        // 2. Status deve reportar configurado e autenticado na sessão
        mockMvc.perform(get("/api/auth/status").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.configured", is(true)))
                .andExpect(jsonPath("$.data.authenticated", is(true)))
                .andExpect(jsonPath("$.data.user.username", is("eduardo")));

        // 3. Outras contas podem ser criadas; o mesmo e-mail, não
        mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new SetupRequest("segunda@exemplo.com", "Segunda", testPassword))))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/auth/register").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new SetupRequest("EDUARDO", "Impostor", testPassword))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Regra de Negócio")));
        org.assertj.core.api.Assertions.assertThat(userRepository.count()).isEqualTo(2);
    }

    @Test
    @DisplayName("Deve realizar login, validar credenciais incorretas e realizar logout")
    void shouldLoginValidateBadCredentialsAndLogout() throws Exception {
        SetupRequest setupReq = new SetupRequest("admin", "Administrador Nexo", testPassword);
        mockMvc.perform(post("/api/auth/setup").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(setupReq)))
                .andExpect(status().isCreated());

        // Login com senha errada
        LoginRequest wrongLogin = new LoginRequest("admin", java.util.UUID.randomUUID().toString());
        mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongLogin)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", is("E-mail ou senha incorretos.")));

        // Login com credenciais corretas
        LoginRequest validLogin = new LoginRequest("admin", testPassword);
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validLogin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username", is("admin")))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession();

        // Acessar rota protegida /api/auth/me com a sessão válida
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username", is("admin")));

        // Logout
        mockMvc.perform(post("/api/auth/logout").with(csrf()).session(session))
                .andExpect(status().isOk());

        // Acesso a rota protegida sem sessão válida deve falhar com 401
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }
}
