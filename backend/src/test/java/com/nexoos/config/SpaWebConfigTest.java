package com.nexoos.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(SpaWebConfig.class)
@Import(SpaWebConfig.class)
@AutoConfigureMockMvc(addFilters = false)
class SpaWebConfigTest {
    @Autowired MockMvc mvc;

    @Test
    void servesShellForNestedClientRoutes() throws Exception {
        mvc.perform(get("/notes/42")).andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"))
                .andExpect(content().string(containsString("SPA test shell")));
    }

    @Test
    void doesNotReplaceApiSwaggerOrMissingAssetsWithShell() throws Exception {
        for (String path : new String[] {"/api", "/api/missing", "/api/swagger-ui/missing", "/assets/missing",
                "/assets/missing.js", "/swagger-ui/missing", "/v3/api-docs/missing", "/missing.png"}) {
            mvc.perform(get(path)).andExpect(status().isNotFound());
        }
    }
}
