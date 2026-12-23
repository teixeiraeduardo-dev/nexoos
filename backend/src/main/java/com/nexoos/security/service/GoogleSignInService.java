package com.nexoos.security.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.common.exception.BusinessException;
import com.nexoos.security.dto.GoogleSignInResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Acesso com Google por Authorization Code + PKCE. A página do Google abre no navegador do sistema e
 * volta para o endereço de loopback; a janela que iniciou o acesso é a única que recebe a sessão,
 * porque o resultado fica preso à sessão HTTP dela.
 */
@Service
public class GoogleSignInService {

    private static final Logger log = LoggerFactory.getLogger(GoogleSignInService.class);
    private static final String STATE_ATTRIBUTE = "nexoos.google.state";
    private static final Duration VALIDITY = Duration.ofMinutes(10);
    private static final Set<String> ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AuthService authService;
    private final ObjectMapper objectMapper;
    private final String clientId;
    private final String clientSecret;
    private final String authorizationUri;
    private final String tokenUri;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final Map<String, Attempt> attempts = new ConcurrentHashMap<>();

    private static final class Attempt {
        final String nonce = randomToken();
        final String verifier = randomToken();
        final String redirectUri;
        final Instant expiresAt = Instant.now().plus(VALIDITY);
        boolean consumed;
        volatile GoogleIdentity identity;
        volatile String failure;

        Attempt(String redirectUri) {
            this.redirectUri = redirectUri;
        }

        boolean expired() {
            return expiresAt.isBefore(Instant.now());
        }

        synchronized boolean consume() {
            if (consumed) return false;
            consumed = true;
            return true;
        }
    }

    public GoogleSignInService(AuthService authService, ObjectMapper objectMapper,
            @Value("${nexoos.google.client-id:}") String clientId,
            @Value("${nexoos.google.client-secret:}") String clientSecret,
            @Value("${nexoos.google.authorization-uri:https://accounts.google.com/o/oauth2/v2/auth}") String authorizationUri,
            @Value("${nexoos.google.token-uri:https://oauth2.googleapis.com/token}") String tokenUri) {
        this.authService = authService;
        this.objectMapper = objectMapper;
        this.clientId = clientId.trim();
        this.clientSecret = clientSecret.trim();
        this.authorizationUri = authorizationUri;
        this.tokenUri = tokenUri;
    }

    public boolean isEnabled() {
        return !clientId.isEmpty() && !clientSecret.isEmpty();
    }

    public String start(HttpServletRequest request) {
        if (!isEnabled()) {
            throw new BusinessException("O acesso com Google não está configurado nesta instalação.");
        }
        attempts.values().removeIf(Attempt::expired);
        HttpSession session = request.getSession();
        forget(session);

        String state = randomToken();
        Attempt attempt = new Attempt("http://127.0.0.1:" + request.getServerPort() + "/api/auth/google/callback");
        attempts.put(state, attempt);
        session.setAttribute(STATE_ATTRIBUTE, state);

        return UriComponentsBuilder.fromUriString(authorizationUri)
                .queryParam("client_id", "{clientId}")
                .queryParam("redirect_uri", "{redirectUri}")
                .queryParam("response_type", "code")
                .queryParam("scope", "{scope}")
                .queryParam("state", state)
                .queryParam("nonce", attempt.nonce)
                .queryParam("code_challenge", challenge(attempt.verifier))
                .queryParam("code_challenge_method", "S256")
                .queryParam("prompt", "select_account")
                .encode()
                .buildAndExpand(clientId, attempt.redirectUri, "openid email profile")
                .toUriString();
    }

    /** Retorno do Google no navegador do sistema. Devolve null quando deu certo ou o motivo da falha. */
    public String callback(String state, String code, String error) {
        Attempt attempt = state == null ? null : attempts.get(state);
        if (attempt == null || attempt.expired() || !attempt.consume()) {
            return "Este pedido de acesso expirou ou já foi usado.";
        }
        if (error != null || code == null || code.isBlank()) {
            return attempt.failure = "O acesso foi cancelado na página do Google.";
        }
        try {
            attempt.identity = readIdentity(requestIdToken(code, attempt), attempt);
            return null;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return attempt.failure = "O acesso com Google foi interrompido.";
        } catch (BusinessException e) {
            return attempt.failure = e.getMessage();
        } catch (IOException | IllegalArgumentException e) {
            log.warn("Falha ao concluir o acesso com Google: {}", e.getClass().getSimpleName());
            return attempt.failure = "Não foi possível falar com o Google. Verifique a internet e tente de novo.";
        }
    }

    /** Consultado pela janela que iniciou o acesso; abre a sessão quando a identidade foi confirmada. */
    public GoogleSignInResponse complete(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        String state = session == null ? null : (String) session.getAttribute(STATE_ATTRIBUTE);
        Attempt attempt = state == null ? null : attempts.get(state);
        if (attempt == null || attempt.expired()) {
            if (session != null) forget(session);
            return GoogleSignInResponse.failed("O tempo para entrar com Google acabou. Tente de novo.");
        }
        if (attempt.failure != null) {
            forget(session);
            return GoogleSignInResponse.failed(attempt.failure);
        }
        if (attempt.identity == null) return GoogleSignInResponse.pending();
        forget(session);
        try {
            return GoogleSignInResponse.done(authService.loginWithGoogle(attempt.identity, request, response));
        } catch (BusinessException e) {
            return GoogleSignInResponse.failed(e.getMessage());
        }
    }

    private void forget(HttpSession session) {
        if (session.getAttribute(STATE_ATTRIBUTE) instanceof String state) attempts.remove(state);
        session.removeAttribute(STATE_ATTRIBUTE);
    }

    private String requestIdToken(String code, Attempt attempt) throws IOException, InterruptedException {
        String form = Map.of(
                "code", code,
                "client_id", clientId,
                "client_secret", clientSecret,
                "redirect_uri", attempt.redirectUri,
                "grant_type", "authorization_code",
                "code_verifier", attempt.verifier
        ).entrySet().stream()
                .map(entry -> entry.getKey() + "=" + URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
        HttpRequest request = HttpRequest.newBuilder(URI.create(tokenUri))
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", MediaType.APPLICATION_FORM_URLENCODED_VALUE)
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            log.warn("Google recusou a troca do código: HTTP {}", response.statusCode());
            throw new BusinessException("O Google recusou o acesso. Confira as credenciais configuradas nesta instalação.");
        }
        return objectMapper.readTree(response.body()).path("id_token").asText();
    }

    /**
     * O token chega direto do endpoint do Google por TLS, caso em que o OpenID Connect Core
     * (3.1.3.7, item 6) dispensa conferir a assinatura. As declarações são sempre validadas.
     */
    private GoogleIdentity readIdentity(String idToken, Attempt attempt) throws IOException {
        String[] parts = idToken.split("\\.");
        if (parts.length != 3) throw invalid();
        JsonNode claims = objectMapper.readTree(Base64.getUrlDecoder().decode(parts[1]));
        boolean valid = ISSUERS.contains(claims.path("iss").asText())
                && clientId.equals(claims.path("aud").asText())
                && attempt.nonce.equals(claims.path("nonce").asText())
                && claims.path("exp").asLong() > Instant.now().getEpochSecond()
                && !claims.path("sub").asText().isBlank();
        if (!valid) throw invalid();
        if (!claims.path("email_verified").asBoolean() || claims.path("email").asText().isBlank()) {
            throw new BusinessException("O e-mail dessa conta Google não está verificado.");
        }
        return new GoogleIdentity(claims.path("sub").asText(), claims.path("email").asText(), claims.path("name").asText());
    }

    private static BusinessException invalid() {
        return new BusinessException("A resposta do Google não pôde ser confirmada. Tente de novo.");
    }

    private static String randomToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String challenge(String verifier) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.US_ASCII));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
