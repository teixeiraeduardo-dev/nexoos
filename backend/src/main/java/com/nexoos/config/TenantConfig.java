package com.nexoos.config;

import org.hibernate.cfg.AvailableSettings;
import org.hibernate.context.spi.CurrentTenantIdentifierResolver;
import org.springframework.boot.autoconfigure.orm.jpa.HibernatePropertiesCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Cada conta vê só os próprios registros. O nome da autenticação é o id da conta;
 * sem sessão, o dono é 0, que não existe, e nenhuma linha aparece.
 */
@Configuration
public class TenantConfig {

    public static final Long NO_ACCOUNT = 0L;

    @Bean
    public HibernatePropertiesCustomizer tenantResolver() {
        return properties -> properties.put(AvailableSettings.MULTI_TENANT_IDENTIFIER_RESOLVER, new AccountResolver());
    }

    public static Long currentAccountId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) return NO_ACCOUNT;
        try {
            return Long.valueOf(auth.getName());
        } catch (NumberFormatException e) {
            return NO_ACCOUNT;
        }
    }

    static final class AccountResolver implements CurrentTenantIdentifierResolver<Long> {
        @Override
        public Long resolveCurrentTenantIdentifier() {
            return currentAccountId();
        }

        @Override
        public boolean validateExistingCurrentSessions() {
            return false;
        }
    }
}
