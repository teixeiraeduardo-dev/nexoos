package com.nexoos.security.service;

import com.nexoos.common.exception.BusinessException;
import com.nexoos.security.model.VerificationCode;
import com.nexoos.security.model.VerificationCode.Purpose;
import com.nexoos.security.repository.VerificationCodeRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;

/** Emite e confere os códigos de 5 dígitos: 15 minutos de validade, 5 tentativas, um envio por minuto. */
@Service
public class VerificationService {

    static final Duration VALIDITY = Duration.ofMinutes(15);
    static final Duration RESEND_WAIT = Duration.ofSeconds(60);
    static final int MAX_ATTEMPTS = 5;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final VerificationCodeRepository codes;
    private final PasswordEncoder passwordEncoder;
    private final MailService mail;

    public VerificationService(VerificationCodeRepository codes, PasswordEncoder passwordEncoder, MailService mail) {
        this.codes = codes;
        this.passwordEncoder = passwordEncoder;
        this.mail = mail;
    }

    @Transactional
    public void issue(Long userId, Purpose purpose, String email, String targetEmail) {
        codes.findFirstByUserIdAndPurposeOrderByCreatedAtDesc(userId, purpose)
                .filter(last -> last.getCreatedAt().isAfter(Instant.now().minus(RESEND_WAIT)))
                .ifPresent(last -> {
                    throw new BusinessException("Um código acabou de ser enviado. Aguarde um minuto para pedir outro.");
                });
        codes.deleteByUserIdAndPurpose(userId, purpose);
        String code = String.format("%05d", RANDOM.nextInt(100_000));
        codes.save(new VerificationCode(userId, purpose, passwordEncoder.encode(code), targetEmail, Instant.now().plus(VALIDITY)));
        if (purpose == Purpose.PASSWORD_RESET) {
            mail.sendCode(email, "Seu código para redefinir a senha do NexoOS",
                    "Use este código para criar uma nova senha:", code);
        } else {
            mail.sendCode(email, "Confirme seu novo e-mail no NexoOS",
                    "Use este código para confirmar o novo e-mail da sua conta:", code);
        }
    }

    /** Confere e consome o código. Tentativas erradas ficam gravadas mesmo que a operação seguinte falhe. */
    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = BusinessException.class)
    public VerificationCode consume(Long userId, Purpose purpose, String code) {
        VerificationCode stored = codes.findFirstByUserIdAndPurposeOrderByCreatedAtDesc(userId, purpose)
                .filter(found -> found.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(() -> new BusinessException("Código expirado ou inexistente. Peça um novo código."));
        if (stored.getAttempts() >= MAX_ATTEMPTS) {
            throw new BusinessException("Muitas tentativas erradas. Peça um novo código.");
        }
        String typed = code == null ? "" : code.replaceAll("\\D", "");
        if (typed.length() != 5 || !passwordEncoder.matches(typed, stored.getCodeHash())) {
            stored.addAttempt();
            codes.save(stored);
            int left = MAX_ATTEMPTS - stored.getAttempts();
            throw new BusinessException(left > 0
                    ? "Código incorreto. Restam " + left + (left == 1 ? " tentativa." : " tentativas.")
                    : "Muitas tentativas erradas. Peça um novo código.");
        }
        codes.delete(stored);
        return stored;
    }
}
