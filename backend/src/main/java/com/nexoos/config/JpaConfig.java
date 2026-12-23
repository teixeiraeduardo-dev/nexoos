package com.nexoos.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

/** Separado da aplicação para não quebrar os testes de fatia (@WebMvcTest). */
@Configuration
@EnableJpaRepositories(basePackages = "com.nexoos", repositoryBaseClass = OwnedRepository.class)
public class JpaConfig {
}
