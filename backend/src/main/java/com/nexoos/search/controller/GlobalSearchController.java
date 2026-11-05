package com.nexoos.search.controller;

import com.nexoos.common.dto.ApiResponse;
import com.nexoos.search.dto.GlobalSearchResponse;
import com.nexoos.search.service.GlobalSearchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/search")
@Tag(name = "Pesquisa Global", description = "Pesquisa unificada em todas as entidades do NexoOS com agrupamento.")
public class GlobalSearchController {

    private final GlobalSearchService globalSearchService;

    public GlobalSearchController(GlobalSearchService globalSearchService) {
        this.globalSearchService = globalSearchService;
    }

    @GetMapping
    @Operation(summary = "Pesquisa global com agrupamento por tipo de entidade")
    public ResponseEntity<ApiResponse<GlobalSearchResponse>> search(@RequestParam(required = false) String q) {
        GlobalSearchResponse response = globalSearchService.search(q);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }
}

