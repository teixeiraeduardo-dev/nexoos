package com.nexoos.security.service;

import com.nexoos.security.dto.SavedAccountResponse;
import com.nexoos.security.model.RememberedAccount;
import com.nexoos.security.model.User;
import com.nexoos.security.repository.RememberedAccountRepository;
import com.nexoos.security.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

/**
 * Contas salvas: um cookie HttpOnly por conta (NEXOOS_ACCOUNT_id), restrito a /api/auth.
 * O token muda a cada entrada e o banco guarda só o SHA-256.
 */
@Service
public class RememberService {

    static final String PREFIX = "NEXOOS_ACCOUNT_";
    static final String PATH = "/api/auth";
    static final Duration LIFETIME = Duration.ofDays(180);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RememberedAccountRepository remembered;
    private final UserRepository users;

    public RememberService(RememberedAccountRepository remembered, UserRepository users) {
        this.remembered = remembered;
        this.users = users;
    }

    @Transactional
    public void remember(User user, HttpServletRequest request, HttpServletResponse response) {
        find(user.getId(), request).ifPresent(remembered::delete);
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        remembered.save(new RememberedAccount(user.getId(), hash(token), Instant.now().plus(LIFETIME)));
        writeCookie(user.getId(), token, LIFETIME, request, response);
    }

    @Transactional
    public List<SavedAccountResponse> list(HttpServletRequest request, HttpServletResponse response) {
        List<SavedAccountResponse> accounts = new ArrayList<>();
        for (Cookie cookie : cookies(request)) {
            Long id = idOf(cookie);
            Optional<User> user = valid(id, cookie.getValue()).flatMap(entry -> users.findById(id));
            if (user.isPresent()) {
                accounts.add(SavedAccountResponse.fromEntity(user.get()));
            } else {
                writeCookie(id, "", Duration.ZERO, request, response);
            }
        }
        return accounts;
    }

    /** Devolve a conta salva e troca o token; vazio se o cookie não vale mais. */
    @Transactional
    public Optional<User> use(Long userId, HttpServletRequest request, HttpServletResponse response) {
        Optional<RememberedAccount> entry = find(userId, request);
        if (entry.isEmpty()) {
            writeCookie(userId, "", Duration.ZERO, request, response);
            return Optional.empty();
        }
        Optional<User> user = users.findById(userId);
        user.ifPresent(found -> remember(found, request, response));
        return user;
    }

    @Transactional
    public void forget(Long userId, HttpServletRequest request, HttpServletResponse response) {
        find(userId, request).ifPresent(remembered::delete);
        writeCookie(userId, "", Duration.ZERO, request, response);
    }

    /** Depois de redefinir a senha, nenhum computador entra sem ela. */
    @Transactional
    public void forgetEverywhere(Long userId) {
        remembered.deleteByUserId(userId);
    }

    public boolean isRemembered(Long userId, HttpServletRequest request) {
        return find(userId, request).isPresent();
    }

    private Optional<RememberedAccount> find(Long userId, HttpServletRequest request) {
        return cookies(request).stream()
                .filter(cookie -> userId.equals(idOf(cookie)))
                .findFirst()
                .flatMap(cookie -> valid(userId, cookie.getValue()));
    }

    private Optional<RememberedAccount> valid(Long userId, String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        return remembered.findByTokenHash(hash(token))
                .filter(entry -> entry.getUserId().equals(userId) && entry.getExpiresAt().isAfter(Instant.now()));
    }

    private static List<Cookie> cookies(HttpServletRequest request) {
        if (request.getCookies() == null) return List.of();
        return java.util.Arrays.stream(request.getCookies())
                .filter(cookie -> cookie.getName().startsWith(PREFIX) && idOf(cookie) != null)
                .toList();
    }

    private static Long idOf(Cookie cookie) {
        try {
            return Long.valueOf(cookie.getName().substring(PREFIX.length()));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static void writeCookie(Long userId, String value, Duration maxAge, HttpServletRequest request, HttpServletResponse response) {
        response.addHeader("Set-Cookie", ResponseCookie.from(PREFIX + userId, value)
                .path(PATH).httpOnly(true).sameSite("Lax").secure(request.isSecure()).maxAge(maxAge).build().toString());
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
