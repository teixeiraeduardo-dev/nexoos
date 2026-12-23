package com.nexoos.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.security.repository.UserRepository;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** O endpoint de token é um servidor local: verifica o protocolo, não a comunicação com o Google real. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccountRecoveryAndGoogleIntegrationTest {

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final Map<String, Object> claims = new HashMap<>();
    private static Map<String, String> tokenRequest;
    private static final HttpServer tokenServer = startTokenServer();

    private final String password = UUID.randomUUID().toString();

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;

    private static HttpServer startTokenServer() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/token", exchange -> {
                tokenRequest = new HashMap<>();
                for (String pair : new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8).split("&")) {
                    String[] parts = pair.split("=", 2);
                    tokenRequest.put(parts[0], URLDecoder.decode(parts[1], StandardCharsets.UTF_8));
                }
                boolean accepted = "codigo-valido".equals(tokenRequest.get("code"));
                String payload = Base64.getUrlEncoder().withoutPadding().encodeToString(JSON.writeValueAsBytes(claims));
                byte[] body = JSON.writeValueAsBytes(accepted ? Map.of("id_token", "e30." + payload + ".assinatura") : Map.of("error", "invalid_grant"));
                exchange.sendResponseHeaders(accepted ? 200 : 400, body.length);
                exchange.getResponseBody().write(body);
                exchange.close();
            });
            server.start();
            return server;
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void google(DynamicPropertyRegistry registry) {
        registry.add("nexoos.google.client-id", () -> "cliente-teste");
        registry.add("nexoos.google.client-secret", () -> "segredo-teste");
        registry.add("nexoos.google.token-uri", () -> "http://127.0.0.1:" + tokenServer.getAddress().getPort() + "/token");
    }

    @AfterAll
    static void stop() {
        tokenServer.stop(0);
    }

    @BeforeEach
    void clean() {
        userRepository.deleteAll();
    }

    private ResultActions send(String path, MockHttpSession session, Map<String, ?> body) throws Exception {
        return mockMvc.perform(post("/api/auth/" + path).with(csrf()).session(session)
                .contentType(MediaType.APPLICATION_JSON).content(JSON.writeValueAsString(body)));
    }

    private JsonNode data(ResultActions result) throws Exception {
        return JSON.readTree(result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8)).path("data");
    }

    private String setup(String username) throws Exception {
        return data(send("setup", new MockHttpSession(), Map.of("username", username, "displayName", "Pessoa", "password", password))
                .andExpect(status().isCreated())).path("recoveryCode").asText();
    }

    /** Inicia o acesso e prepara as declarações que o provedor local vai devolver. */
    private Map<String, String> startGoogle(MockHttpSession session, String email) throws Exception {
        String url = data(send("google/start", session, Map.of()).andExpect(status().isOk())).path("authorizationUrl").asText();
        assertThat(url).startsWith("https://accounts.google.com/o/oauth2/v2/auth?");
        Map<String, String> query = new HashMap<>();
        UriComponentsBuilder.fromUriString(url).build().getQueryParams().toSingleValueMap()
                .forEach((key, value) -> query.put(key, URLDecoder.decode(value, StandardCharsets.UTF_8)));
        claims.clear();
        claims.putAll(Map.of("iss", "https://accounts.google.com", "aud", "cliente-teste", "sub", "google-1",
                "nonce", query.get("nonce"), "exp", Instant.now().plusSeconds(300).getEpochSecond(),
                "email", email, "email_verified", true, "name", "Pessoa Google"));
        return query;
    }

    private void callback(String state, String expected) throws Exception {
        mockMvc.perform(get("/api/auth/google/callback").param("state", state).param("code", "codigo-valido"))
                .andExpect(status().isOk()).andExpect(content().string(containsString(expected)));
    }

    @Test
    void recoversPasswordOnceWithTheCodeShownAtSetup() throws Exception {
        String code = setup("pessoa@exemplo.com");
        assertThat(code).matches("[0-9A-Z]{5}(-[0-9A-Z]{5}){3}");
        assertThat(userRepository.findAll().get(0).getRecoveryCodeHash()).startsWith("$2").doesNotContain(code);

        String newPassword = UUID.randomUUID().toString();
        send("recover", new MockHttpSession(), Map.of("username", "pessoa@exemplo.com", "recoveryCode", "00000-00000-00000-00000", "password", newPassword))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message", is("E-mail ou código de recuperação incorretos.")));
        send("recover", new MockHttpSession(), Map.of("username", "pessoa@exemplo.com", "recoveryCode", code, "password", "curta"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.validationErrors.password").exists());

        MockHttpSession session = new MockHttpSession();
        var body = Map.of("username", "PESSOA@exemplo.com", "recoveryCode", code.toLowerCase().replace("-", " "), "password", newPassword);
        String next = data(send("recover", session, body).andExpect(status().isOk())).path("recoveryCode").asText();
        assertThat(next).isNotBlank().isNotEqualTo(code);
        mockMvc.perform(get("/api/auth/status").session(session)).andExpect(jsonPath("$.data.authenticated", is(true)));
        send("recover", new MockHttpSession(), body).andExpect(status().isBadRequest());
        send("login", new MockHttpSession(), Map.of("username", "pessoa@exemplo.com", "password", password)).andExpect(status().isUnauthorized());
        send("login", new MockHttpSession(), Map.of("username", "pessoa@exemplo.com", "password", newPassword)).andExpect(status().isOk());
    }

    @Test
    void replacesRecoveryCodeOnlyForTheConnectedAccountWithItsPassword() throws Exception {
        setup("pessoa@exemplo.com");
        send("recovery-code", new MockHttpSession(), Map.of("password", password)).andExpect(status().isUnauthorized());
        MockHttpSession session = new MockHttpSession();
        send("login", session, Map.of("username", "pessoa@exemplo.com", "password", password)).andExpect(status().isOk());
        send("recovery-code", session, Map.of("password", "errada")).andExpect(status().isBadRequest());
        String code = data(send("recovery-code", session, Map.of("password", password)).andExpect(status().isOk())).path("recoveryCode").asText();
        send("recover", new MockHttpSession(), Map.of("username", "pessoa@exemplo.com", "recoveryCode", code, "password", password)).andExpect(status().isOk());
    }

    @Test
    void createsTheFirstAccountWithGoogleAndBindsTheSessionThatStarted() throws Exception {
        MockHttpSession session = new MockHttpSession();
        Map<String, String> query = startGoogle(session, "Pessoa@Exemplo.com");
        assertThat(query).containsEntry("code_challenge_method", "S256").containsEntry("client_id", "cliente-teste");
        assertThat(query.get("redirect_uri")).startsWith("http://127.0.0.1:").endsWith("/api/auth/google/callback");
        send("google/complete", session, Map.of()).andExpect(jsonPath("$.data.state", is("PENDING")));

        callback(query.get("state"), "Acesso confirmado");
        String challenge = Base64.getUrlEncoder().withoutPadding().encodeToString(MessageDigest.getInstance("SHA-256")
                .digest(tokenRequest.get("code_verifier").getBytes(StandardCharsets.US_ASCII)));
        assertThat(challenge).isEqualTo(query.get("code_challenge"));
        callback(query.get("state"), "expirou ou já foi usado");

        send("google/complete", new MockHttpSession(), Map.of()).andExpect(jsonPath("$.data.state", is("FAILED")));
        send("google/complete", session, Map.of()).andExpect(jsonPath("$.data.state", is("DONE")))
                .andExpect(jsonPath("$.data.user.username", is("pessoa@exemplo.com")))
                .andExpect(jsonPath("$.data.user.hasPassword", is(false)))
                .andExpect(jsonPath("$.data.recoveryCode").isNotEmpty());
        mockMvc.perform(get("/api/auth/status").session(session)).andExpect(jsonPath("$.data.authenticated", is(true)));
    }

    @Test
    void linksTheExistingAccountByVerifiedEmailAndCreatesOthers() throws Exception {
        setup("pessoa@exemplo.com");
        // Outra conta Google cria outra conta neste computador, sem tocar na primeira.
        MockHttpSession other = new MockHttpSession();
        String otherState = startGoogle(other, "outra@exemplo.com").get("state");
        claims.put("sub", "google-2");
        callback(otherState, "Acesso confirmado");
        send("google/complete", other, Map.of()).andExpect(jsonPath("$.data.state", is("DONE")))
                .andExpect(jsonPath("$.data.user.username", is("outra@exemplo.com")));

        MockHttpSession session = new MockHttpSession();
        callback(startGoogle(session, "pessoa@exemplo.com").get("state"), "Acesso confirmado");
        send("google/complete", session, Map.of()).andExpect(jsonPath("$.data.state", is("DONE")))
                .andExpect(jsonPath("$.data.recoveryCode", nullValue()));
        assertThat(userRepository.findByUsernameIgnoreCase("pessoa@exemplo.com").orElseThrow().getGoogleSubject()).isEqualTo("google-1");
        send("login", new MockHttpSession(), Map.of("username", "pessoa@exemplo.com", "password", password)).andExpect(status().isOk());
    }

    @Test
    void rejectsForgedClaimsUnverifiedEmailAndCancellation() throws Exception {
        for (Map.Entry<String, Object> wrong : Map.<String, Object>of("nonce", "outro", "aud", "outro", "iss", "https://exemplo.com",
                "exp", 1L, "email_verified", false).entrySet()) {
            MockHttpSession session = new MockHttpSession();
            String state = startGoogle(session, "pessoa@exemplo.com").get("state");
            claims.put(wrong.getKey(), wrong.getValue());
            callback(state, "Não deu certo");
            send("google/complete", session, Map.of()).andExpect(jsonPath("$.data.state", is("FAILED")));
        }
        MockHttpSession session = new MockHttpSession();
        String state = startGoogle(session, "pessoa@exemplo.com").get("state");
        mockMvc.perform(get("/api/auth/google/callback").param("state", state).param("error", "access_denied"))
                .andExpect(content().string(containsString("cancelado")));
        send("google/complete", session, Map.of()).andExpect(jsonPath("$.data.message", containsString("cancelado")));
        assertThat(userRepository.count()).isZero();
    }
}
