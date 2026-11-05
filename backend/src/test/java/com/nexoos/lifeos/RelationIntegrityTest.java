package com.nexoos.lifeos;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@WithMockUser(roles = "ADMIN")
@Transactional
class RelationIntegrityTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired EntityManager entityManager;

    JsonNode create(String path, Object body) throws Exception {
        return json.readTree(mvc.perform(post(path).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("data");
    }

    void flush() { entityManager.flush(); entityManager.clear(); }

    @ParameterizedTest
    @ValueSource(strings = {"projects", "goals"})
    void rejectsMilestonesBelongingToAnotherParent(String domain) throws Exception {
        String path = "/api/" + domain;
        String name = domain.equals("projects") ? "name" : "title";
        long first = create(path, Map.of(name, "First")).get("id").asLong();
        long second = create(path, Map.of(name, "Second")).get("id").asLong();
        long milestone = create(path + "/" + first + "/milestones", Map.of("title", "Own milestone")).get("id").asLong();
        mvc.perform(patch(path + "/" + second + "/milestones/" + milestone + "/toggle").with(csrf()))
                .andExpect(status().isNotFound());
        mvc.perform(delete(path + "/" + second + "/milestones/" + milestone).with(csrf()))
                .andExpect(status().isNotFound());
        mvc.perform(patch(path + "/" + first + "/milestones/" + milestone + "/toggle").with(csrf()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.completed").value(true));
    }

    @Test
    void rejectsForeignStepsAndRecalculatesEmptyTrack() throws Exception {
        String path = "/api/dev/study-tracks";
        JsonNode first = create(path, Map.of("title", "First", "steps", List.of(Map.of("title", "Done", "completed", true))));
        long id = first.get("id").asLong();
        long step = first.get("steps").get(0).get("id").asLong();
        long other = create(path, Map.of("title", "Other")).get("id").asLong();
        mvc.perform(patch(path + "/" + other + "/steps/" + step + "/toggle").with(csrf())).andExpect(status().isNotFound());
        mvc.perform(put(path + "/" + other + "/steps/" + step).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("title", "Tampered")))).andExpect(status().isNotFound());
        mvc.perform(delete(path + "/" + other + "/steps/" + step).with(csrf())).andExpect(status().isNotFound());
        mvc.perform(delete(path + "/" + id + "/steps/" + step).with(csrf()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));
    }

    @Test
    void keepsUnchangedTagsAndDeduplicatesRelationsWhenEditing() throws Exception {
        long task = create("/api/tasks", Map.of("title", "Linked task")).get("id").asLong();
        Map<String, Object> relation = Map.of("targetType", "TASK", "targetId", task);
        var body = Map.of("title", "Note", "tags", List.of("stable", "stable"), "relations", List.of(relation, relation));
        long note = create("/api/notes", body).get("id").asLong();
        flush();
        mvc.perform(put("/api/notes/" + note).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.tags", hasSize(1)))
                .andExpect(jsonPath("$.data.relations", hasSize(1)));
        flush();
        mvc.perform(delete("/api/tasks/" + task).with(csrf())).andExpect(status().isOk());
        flush();
        mvc.perform(get("/api/notes/" + note)).andExpect(jsonPath("$.data.relations", hasSize(0)));
    }

    @Test
    void validatesNestedInputAndMissingTargets() throws Exception {
        mvc.perform(post("/api/notes").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("title", "Invalid", "relations", List.of(Map.of("targetId", 1))))))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/notes").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("title", "Invalid", "relations", List.of(Map.of("targetType", "TASK", "targetId", Long.MAX_VALUE))))))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/dev/study-tracks").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("title", "Invalid", "steps", List.of(Map.of("title", ""))))))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/dev/study-tracks").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("title", "Invalid", "steps", List.of(Map.of("title", "Step", "noteId", Long.MAX_VALUE))))))
                .andExpect(status().isNotFound());
    }

    @Test
    void detachesOptionalLinksWhenDeletingParents() throws Exception {
        long project = create("/api/projects", Map.of("name", "Parent")).get("id").asLong();
        long goal = create("/api/goals", Map.of("title", "Goal")).get("id").asLong();
        long task = create("/api/tasks", Map.of("title", "Task", "projectId", project, "goalId", goal)).get("id").asLong();
        long dev = create("/api/dev/projects", Map.of("name", "Dev", "projectId", project)).get("id").asLong();
        long snippet = create("/api/dev/snippets", Map.of("title", "Snippet", "language", "Java", "codeContent", "code", "devProjectId", dev)).get("id").asLong();
        long note = create("/api/notes", Map.of("title", "Note")).get("id").asLong();
        long track = create("/api/dev/study-tracks", Map.of("title", "Track", "steps", List.of(Map.of("title", "Step", "noteId", note)))).get("id").asLong();
        for (String path : List.of("/api/projects/" + project, "/api/goals/" + goal, "/api/notes/" + note, "/api/dev/projects/" + dev)) {
            mvc.perform(delete(path).with(csrf())).andExpect(status().isOk());
            flush();
        }
        mvc.perform(get("/api/tasks/" + task)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.projectId").doesNotExist()).andExpect(jsonPath("$.data.goalId").doesNotExist());
        mvc.perform(get("/api/dev/snippets/" + snippet)).andExpect(status().isOk()).andExpect(jsonPath("$.data.devProjectId").doesNotExist());
        mvc.perform(get("/api/dev/study-tracks/" + track)).andExpect(status().isOk()).andExpect(jsonPath("$.data.steps[0].noteId").doesNotExist());
    }
}
