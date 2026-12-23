package com.nexoos.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI nexoosOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("NexoOS API")
                        .description("API REST do NexoOS — Sistema pessoal de produtividade, organização do conhecimento e desenvolvimento de software.")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("NexoOS Local Workstation")
                                .url("http://127.0.0.1:8080"))
                        .license(new License()
                                .name("Uso Pessoal / MIT")
                                .url("https://opensource.org/licenses/MIT")));
    }
}
