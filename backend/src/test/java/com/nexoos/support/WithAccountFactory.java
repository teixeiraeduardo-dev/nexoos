package com.nexoos.support;

import com.nexoos.security.model.User;
import com.nexoos.security.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithSecurityContextFactory;

import java.util.List;

public class WithAccountFactory implements WithSecurityContextFactory<WithAccount> {

    @Autowired
    private UserRepository users;

    @Override
    public SecurityContext createSecurityContext(WithAccount account) {
        User user = users.findByUsernameIgnoreCase(account.value())
                .orElseGet(() -> users.save(new User(account.value(), "{noop}x", "Conta de teste", "ROLE_ADMIN")));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(
                String.valueOf(user.getId()), null, List.of(new SimpleGrantedAuthority(user.getRole()))));
        return context;
    }
}
