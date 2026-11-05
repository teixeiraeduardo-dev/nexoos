package com.nexoos.lifeos;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
@Transactional
class ContractRegressionTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test
    void listsRecordsWithAbsentAndPresentTextFilters() throws Exception {
        for (String path : new String[] {"/api/tasks", "/api/projects", "/api/goals", "/api/habits",
                "/api/notes", "/api/dev/projects", "/api/dev/sessions", "/api/dev/snippets",
                "/api/dev/errors", "/api/dev/study-tracks"}) {
            mvc.perform(get(path)).andExpect(status().isOk());
            mvc.perform(get(path).param("query", "regression")).andExpect(status().isOk());
        }
        mvc.perform(get("/api/dev/errors").param("technology", "Java").param("language", "Java"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/dev/snippets").param("language", "Java"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/dev/study-tracks").param("category", "Backend"))
                .andExpect(status().isOk());
    }

    JsonNode create(String path, String body) throws Exception {
        return json.readTree(mvc.perform(post(path).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("data");
    }

    @Test
    void acceptsArchivedProjectAndRejectsUnknownStatuses() throws Exception {
        create("/api/projects", """
                {"name":"Archived project","status":"ARCHIVED"}""");
        mvc.perform(post("/api/projects").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                {"name":"Invalid","status":"CANCELLED"}"""))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/goals").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                {"title":"Invalid","status":"ABANDONED"}"""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void combinesGoalFilters() throws Exception {
        create("/api/goals", """
                {"title":"Paused regression","horizon":"SHORT_TERM","status":"PAUSED"}""");
        create("/api/goals", """
                {"title":"Active regression","horizon":"SHORT_TERM","status":"IN_PROGRESS"}""");
        mvc.perform(get("/api/goals").param("horizon", "SHORT_TERM").param("status", "PAUSED"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data", hasSize(1)));
    }

    @Test
    void combinesFavoriteTagTextAndArchiveFilters() throws Exception {
        create("/api/notes", """
                {"title":"filter-regression","tags":["filter-regression"],"isFavorite":true,"isArchived":true}""");
        create("/api/notes", """
                {"title":"filter-regression","tags":["filter-regression"],"isFavorite":false,"isArchived":true}""");
        mvc.perform(get("/api/notes").param("query", "filter-regression").param("tag", "filter-regression")
                        .param("isFavorite", "true").param("isArchived", "true"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data", hasSize(1)));
    }
}
