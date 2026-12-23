package com.nexoos.search.dto;

import java.util.Map;

public record SearchResultItem(
        SearchResultType type,
        Long id,
        String title,
        String snippet,
        String targetTab,
        Map<String, String> metadata
) {
}

