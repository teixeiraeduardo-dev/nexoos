package com.nexoos.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.security.repository.UserRepository;
import com.nexoos.security.service.MailService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Várias contas no mesmo computador, contas salvas, códigos por e-mail e configurações. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MultipleAccountsIntegrationTest {

    private static final ObjectMapper JSON = new ObjectMapper();
    private final String password = UUID.randomUUID().toString();

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private RecordingMail mailService;

    /** Guarda os e-mails em vez de enviar (o Mockito não roda no Java 27). */
    static class RecordingMail extends MailService {
        final List<String[]> sent = new ArrayList<>();

        RecordingMail() {
            super(new org.springframework.beans.factory.support.StaticListableBeanFactory()
                    .getBeanProvider(org.springframework.mail.javamail.JavaMailSender.class), "", "");
        }

        @Override public boolean isEnabled() { return true; }

        @Override public void sendCode(String to, String subject, String intro, String code) {
            sent.add(new String[]{to, code});
        }
    }

    @TestConfiguration
    static class MailConfig {
        @Bean @Primary RecordingMail recordingMail() { return new RecordingMail(); }
    }

    @BeforeEach
    void clean() {
        userRepository.deleteAll();
        mailService.sent.clear();
    }

    private ResultActions json(MockHttpServletRequestBuilder request, MockHttpSession session, Object body) throws Exception {
        return mockMvc.perform(request.with(csrf()).session(session)
                .contentType(MediaType.APPLICATION_JSON).content(JSON.writeValueAsString(body)));
    }

    private JsonNode data(ResultActions result) throws Exception {
        return JSON.readTree(result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8)).path("data");
    }

    private MockHttpSession register(String email, String name, boolean remember) throws Exception {
        MockHttpSession session = new MockHttpSession();
        json(post("/api/auth/register"), session, Map.of("username", email, "displayName", name, "password", password, "remember", remember))
                .andExpect(status().isCreated());
        return session;
    }

    private String sentCode(String to) {
        return mailService.sent.stream().filter(mail -> mail[0].equals(to)).reduce((first, last) -> last)
                .orElseThrow(() -> new AssertionError("Nenhum e-mail para " + to))[1];
    }

    @Test
    void keepsEachAccountsDataApart() throws Exception {
        MockHttpSession ana = register("ana@exemplo.com", "Ana", false);
        MockHttpSession bruno = register("bruno@exemplo.com", "Trabalho", false);

        long taskId = data(json(post("/api/tasks"), ana, Map.of("title", "Tarefa da Ana")).andExpect(status().isCreated())).path("id").asLong();

        mockMvc.perform(get("/api/tasks").session(ana)).andExpect(jsonPath("$.data[*].title", org.hamcrest.Matchers.contains("Tarefa da Ana")));
        mockMvc.perform(get("/api/tasks").session(bruno)).andExpect(jsonPath("$.data", hasSize(0)));
        mockMvc.perform(get("/api/tasks/" + taskId).session(bruno)).andExpect(status().isNotFound());
        json(put("/api/tasks/" + taskId), bruno, Map.of("title", "Invadida")).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/tasks/" + taskId).with(csrf()).session(bruno)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/search").param("q", "Ana").session(bruno)).andExpect(status().isOk())
                .andExpect(content -> assertThat(content.getResponse().getContentAsString(StandardCharsets.UTF_8)).doesNotContain("Tarefa da Ana"));
        mockMvc.perform(get("/api/tasks/" + taskId).session(ana)).andExpect(jsonPath("$.data.title", is("Tarefa da Ana")));
    }

    @Test
    void savedAccountsEnterWithoutPasswordAndRotateTheirToken() throws Exception {
        register("ana@exemplo.com", "Ana", true);
        long anaId = userRepository.findByUsernameIgnoreCase("ana@exemplo.com").orElseThrow().getId();
        MockHttpServletResponse login = json(post("/api/auth/login"), new MockHttpSession(),
                Map.of("username", "ana@exemplo.com", "password", password, "remember", true)).andExpect(status().isOk())
                .andReturn().getResponse();
        Cookie saved = login.getCookie("NEXOOS_ACCOUNT_" + anaId);
        assertThat(saved).isNotNull();
        assertThat(saved.isHttpOnly()).isTrue();
        assertThat(saved.getPath()).isEqualTo("/api/auth");

        mockMvc.perform(get("/api/auth/saved-accounts").cookie(saved))
                .andExpect(jsonPath("$.data[0].displayName", is("Ana")))
                .andExpect(jsonPath("$.data[0].username", is("ana@exemplo.com")));
        mockMvc.perform(get("/api/auth/saved-accounts")).andExpect(jsonPath("$.data", hasSize(0)));

        MockHttpSession session = new MockHttpSession();
        MockHttpServletResponse entered = mockMvc.perform(post("/api/auth/saved-accounts/" + anaId + "/login").with(csrf())
                .session(session).cookie(saved)).andExpect(status().isOk()).andReturn().getResponse();
        mockMvc.perform(get("/api/auth/status").session(session)).andExpect(jsonPath("$.data.user.displayName", is("Ana")));
        Cookie rotated = entered.getCookie("NEXOOS_ACCOUNT_" + anaId);
        assertThat(rotated.getValue()).isNotEqualTo(saved.getValue());

        // O token antigo não abre mais a conta, e um id trocado também não.
        mockMvc.perform(post("/api/auth/saved-accounts/" + anaId + "/login").with(csrf()).cookie(saved)).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/saved-accounts/" + (anaId + 99) + "/login").with(csrf())
                .cookie(new Cookie("NEXOOS_ACCOUNT_" + (anaId + 99), rotated.getValue()))).andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/auth/saved-accounts/" + anaId).with(csrf()).cookie(rotated)).andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/saved-accounts/" + anaId + "/login").with(csrf()).cookie(rotated)).andExpect(status().isUnauthorized());
    }

    @Test
    void resetsPasswordOnlyWithTheFiveDigitCodeSentByEmail() throws Exception {
        register("ana@exemplo.com", "Ana", false);
        json(post("/api/auth/password-reset/code"), new MockHttpSession(), Map.of("email", "ninguem@exemplo.com")).andExpect(status().isOk());
        assertThat(mailService.sent).isEmpty();

        json(post("/api/auth/password-reset/code"), new MockHttpSession(), Map.of("email", "ANA@exemplo.com")).andExpect(status().isOk());
        String code = sentCode("ana@exemplo.com");
        assertThat(code).matches("\\d{5}");
        json(post("/api/auth/password-reset/code"), new MockHttpSession(), Map.of("email", "ana@exemplo.com"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message", containsString("Aguarde")));

        String newPassword = UUID.randomUUID().toString();
        String wrong = code.equals("00000") ? "11111" : "00000";
        json(post("/api/auth/password-reset"), new MockHttpSession(), Map.of("email", "ana@exemplo.com", "code", wrong, "password", newPassword))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message", containsString("Restam 4")));
        json(post("/api/auth/password-reset"), new MockHttpSession(), Map.of("email", "ana@exemplo.com", "code", code, "password", "curta"))
                .andExpect(status().isBadRequest());

        MockHttpSession session = new MockHttpSession();
        json(post("/api/auth/password-reset"), session, Map.of("email", "ana@exemplo.com", "code", code, "password", newPassword))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/status").session(session)).andExpect(jsonPath("$.data.authenticated", is(true)));
        json(post("/api/auth/password-reset"), new MockHttpSession(), Map.of("email", "ana@exemplo.com", "code", code, "password", password))
                .andExpect(status().isBadRequest());
        json(post("/api/auth/login"), new MockHttpSession(), Map.of("username", "ana@exemplo.com", "password", password)).andExpect(status().isUnauthorized());
        json(post("/api/auth/login"), new MockHttpSession(), Map.of("username", "ana@exemplo.com", "password", newPassword)).andExpect(status().isOk());
    }

    @Test
    void blocksTheCodeAfterFiveWrongAttempts() throws Exception {
        register("ana@exemplo.com", "Ana", false);
        json(post("/api/auth/password-reset/code"), new MockHttpSession(), Map.of("email", "ana@exemplo.com")).andExpect(status().isOk());
        String code = sentCode("ana@exemplo.com");
        String wrong = code.equals("00000") ? "11111" : "00000";
        for (int i = 0; i < 5; i++) {
            json(post("/api/auth/password-reset"), new MockHttpSession(), Map.of("email", "ana@exemplo.com", "code", wrong, "password", password))
                    .andExpect(status().isBadRequest());
        }
        json(post("/api/auth/password-reset"), new MockHttpSession(), Map.of("email", "ana@exemplo.com", "code", code, "password", password))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message", containsString("Muitas tentativas")));
    }

    @Test
    void changesProfilePhotoEmailPasswordPreferencesAndDeletesTheAccount() throws Exception {
        MockHttpSession session = register("ana@exemplo.com", "Ana", false);
        register("bruno@exemplo.com", "Bruno", false);

        json(put("/api/account/profile"), session, Map.of("displayName", "Ana Pessoal")).andExpect(jsonPath("$.data.displayName", is("Ana Pessoal")));

        json(put("/api/account/avatar"), session, Map.of("avatar", "data:text/html;base64,PHNjcmlwdD4=")).andExpect(status().isBadRequest());
        json(put("/api/account/avatar"), session, Map.of("avatar", "data:image/png;base64,iVBORw0KGgo=")).andExpect(jsonPath("$.data.avatar", org.hamcrest.Matchers.startsWith("data:image/png")));
        mockMvc.perform(delete("/api/account/avatar").with(csrf()).session(session)).andExpect(jsonPath("$.data.avatar", nullValue()));

        json(put("/api/account/preferences"), session, Map.of("theme", "escuro", "notifications", Map.of("tasks", true)))
                .andExpect(jsonPath("$.data.preferences", containsString("escuro")));

        String newPassword = UUID.randomUUID().toString();
        json(post("/api/account/password"), session, Map.of("currentPassword", "errada", "newPassword", newPassword)).andExpect(status().isBadRequest());
        json(post("/api/account/password"), session, Map.of("currentPassword", password, "newPassword", newPassword)).andExpect(status().isOk());

        json(post("/api/account/email/code"), session, Map.of("email", "bruno@exemplo.com", "currentPassword", newPassword))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message", containsString("Já existe")));
        json(post("/api/account/email/code"), session, Map.of("email", "ana.nova@exemplo.com", "currentPassword", newPassword)).andExpect(status().isOk());
        String code = sentCode("ana.nova@exemplo.com");
        json(post("/api/account/email"), session, Map.of("code", code)).andExpect(jsonPath("$.data.email", is("ana.nova@exemplo.com")));
        mockMvc.perform(get("/api/auth/status").session(session)).andExpect(jsonPath("$.data.authenticated", is(true)));
        json(post("/api/auth/login"), new MockHttpSession(), Map.of("username", "ana.nova@exemplo.com", "password", newPassword)).andExpect(status().isOk());

        json(post("/api/account/delete"), session, Map.of("password", "errada")).andExpect(status().isBadRequest());
        json(post("/api/account/delete"), session, Map.of("password", newPassword)).andExpect(status().isOk());
        assertThat(userRepository.findByUsernameIgnoreCase("ana.nova@exemplo.com")).isEmpty();
        assertThat(userRepository.findByUsernameIgnoreCase("bruno@exemplo.com")).isPresent();
        mockMvc.perform(get("/api/account").session(session)).andExpect(status().isUnauthorized());
    }
}
