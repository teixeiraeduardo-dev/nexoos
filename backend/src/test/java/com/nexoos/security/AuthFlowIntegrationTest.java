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
    @DisplayName("Deve realizar o setup inicial com sucesso e bloquear tentativa subsequente")
    void shouldSetupInitialUserSuccessfullyAndBlockSubsequentAttempts() throws Exception {
        SetupRequest setupReq = new SetupRequest("eduardo", "Eduardo Dev", "SenhaForte@2026");

        // 1. Setup inicial do primeiro usuário
        MvcResult setupResult = mockMvc.perform(post("/api/auth/setup")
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

        // 3. Segunda tentativa de setup deve ser rejeitada com 400 Bad Request
        SetupRequest secondSetup = new SetupRequest("hacker", "Impostor", "OutraSenha123");
        mockMvc.perform(post("/api/auth/setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(secondSetup)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Regra de Negócio")));
    }

    @Test
    @DisplayName("Deve realizar login, validar credenciais incorretas e realizar logout")
    void shouldLoginValidateBadCredentialsAndLogout() throws Exception {
        SetupRequest setupReq = new SetupRequest("admin", "Administrador Nexo", "MinhaSenhaSegura123");
        mockMvc.perform(post("/api/auth/setup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(setupReq)))
                .andExpect(status().isCreated());

        // Login com senha errada
        LoginRequest wrongLogin = new LoginRequest("admin", "SenhaErrada999");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongLogin)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", is("Usuário ou senha incorretos.")));

        // Login com credenciais corretas
        LoginRequest validLogin = new LoginRequest("admin", "MinhaSenhaSegura123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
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
        mockMvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isOk());

        // Acesso a rota protegida sem sessão válida deve falhar com 401
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }
}
