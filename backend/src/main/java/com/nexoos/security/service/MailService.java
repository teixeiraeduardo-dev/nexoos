package com.nexoos.security.service;

import com.nexoos.common.exception.BusinessException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/** Envia os códigos pelo SMTP configurado em MAIL_USERNAME e MAIL_PASSWORD (Gmail por padrão). */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final ObjectProvider<JavaMailSender> sender;
    private final String from;

    public MailService(ObjectProvider<JavaMailSender> sender,
                       @Value("${spring.mail.username:}") String username,
                       @Value("${nexoos.mail.from:}") String from) {
        this.sender = sender;
        this.from = StringUtils.hasText(from) ? from : username;
    }

    public boolean isEnabled() {
        return StringUtils.hasText(from) && sender.getIfAvailable() != null;
    }

    public void sendCode(String to, String subject, String intro, String code) {
        JavaMailSender mail = sender.getIfAvailable();
        if (!isEnabled() || mail == null) {
            throw new BusinessException("O envio de e-mail não está configurado neste computador. Use o código de recuperação.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("NexoOS <" + from + ">");
        message.setTo(to);
        message.setSubject(subject);
        message.setText(intro + "\n\n" + code + "\n\nO código vale por 15 minutos. Se não foi você, ignore este e-mail.\n\nNexoOS");
        try {
            mail.send(message);
        } catch (MailException e) {
            log.warn("Falha ao enviar e-mail: {}", e.getMessage());
            throw new BusinessException("Não foi possível enviar o e-mail agora. Confira a conexão e tente de novo.");
        }
    }
}
