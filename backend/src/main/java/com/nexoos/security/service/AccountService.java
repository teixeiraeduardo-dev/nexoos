package com.nexoos.security.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexoos.common.exception.BusinessException;
import com.nexoos.security.dto.AccountRequests.*;
import com.nexoos.security.dto.UserResponse;
import com.nexoos.security.model.User;
import com.nexoos.security.model.VerificationCode;
import com.nexoos.security.model.VerificationCode.Purpose;
import com.nexoos.security.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.regex.Pattern;

/** Configurações da conta conectada: perfil, foto, e-mail, senha, preferências e exclusão. */
@Service
public class AccountService {

    /** Imagem já reduzida no cliente: cerca de 500 KB em base64. */
    static final int MAX_AVATAR_CHARS = 700_000;
    static final int MAX_PREFERENCES_CHARS = 8_000;
    private static final Pattern AVATAR = Pattern.compile("^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$");

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final VerificationService verification;
    private final RememberService rememberService;
    private final AuthService authService;
    private final ObjectMapper objectMapper;

    public AccountService(UserRepository users, PasswordEncoder passwordEncoder, VerificationService verification,
                          RememberService rememberService, AuthService authService, ObjectMapper objectMapper) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.verification = verification;
        this.rememberService = rememberService;
        this.authService = authService;
        this.objectMapper = objectMapper;
    }

    private User current() {
        return authService.getCurrentAuthenticatedUser()
                .orElseThrow(() -> new BusinessException("Entre na sua conta para continuar."));
    }

    private void checkPassword(User user, String password) {
        if (user.isPasswordSet() && (password == null || !passwordEncoder.matches(password, user.getPasswordHash()))) {
            throw new BusinessException("Senha atual incorreta.");
        }
    }

    @Transactional(readOnly = true)
    public UserResponse get() {
        return UserResponse.fromEntity(current());
    }

    @Transactional
    public UserResponse updateProfile(ProfileRequest request) {
        User user = current();
        user.setDisplayName(request.displayName().trim());
        return UserResponse.fromEntity(users.save(user));
    }

    @Transactional
    public UserResponse setAvatar(AvatarRequest request) {
        String avatar = request.avatar().trim();
        if (avatar.length() > MAX_AVATAR_CHARS || !AVATAR.matcher(avatar).matches()) {
            throw new BusinessException("Use uma imagem PNG, JPEG ou WebP de até 500 KB.");
        }
        User user = current();
        user.setAvatar(avatar);
        return UserResponse.fromEntity(users.save(user));
    }

    @Transactional
    public UserResponse removeAvatar() {
        User user = current();
        user.setAvatar(null);
        return UserResponse.fromEntity(users.save(user));
    }

    @Transactional
    public UserResponse changePassword(PasswordChangeRequest request) {
        User user = current();
        checkPassword(user, request.currentPassword());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setPasswordSet(true);
        return UserResponse.fromEntity(users.save(user));
    }

    /** Envia o código para o novo endereço; o e-mail só muda depois da confirmação. */
    public void requestEmailChange(EmailChangeRequest request) {
        User user = current();
        checkPassword(user, request.currentPassword());
        String email = AuthService.normalizeLogin(request.email());
        if (email.equalsIgnoreCase(user.getUsername())) {
            throw new BusinessException("Esse já é o e-mail da conta.");
        }
        if (users.existsByUsernameIgnoreCase(email)) {
            throw new BusinessException("Já existe uma conta com esse e-mail neste computador.");
        }
        verification.issue(user.getId(), Purpose.EMAIL_CHANGE, email, email);
    }

    @Transactional
    public UserResponse confirmEmailChange(CodeRequest request) {
        User user = current();
        VerificationCode code = verification.consume(user.getId(), Purpose.EMAIL_CHANGE, request.code());
        if (users.existsByUsernameIgnoreCase(code.getTargetEmail())) {
            throw new BusinessException("Já existe uma conta com esse e-mail neste computador.");
        }
        user.setUsername(code.getTargetEmail());
        return UserResponse.fromEntity(users.save(user));
    }

    @Transactional
    public UserResponse savePreferences(JsonNode preferences) {
        if (preferences == null || !preferences.isObject()) {
            throw new BusinessException("Preferências inválidas.");
        }
        String json;
        try {
            json = objectMapper.writeValueAsString(preferences);
        } catch (Exception e) {
            throw new BusinessException("Preferências inválidas.");
        }
        if (json.length() > MAX_PREFERENCES_CHARS) {
            throw new BusinessException("Preferências grandes demais.");
        }
        User user = current();
        user.setPreferences(json);
        return UserResponse.fromEntity(users.save(user));
    }

    /** Apaga a conta e todos os dados dela (o banco remove em cascata). */
    @Transactional
    public void delete(PasswordRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        User user = current();
        checkPassword(user, request.password());
        rememberService.forget(user.getId(), httpRequest, httpResponse);
        users.delete(user);
        users.flush();
        authService.logout(httpRequest, httpResponse);
    }
}
