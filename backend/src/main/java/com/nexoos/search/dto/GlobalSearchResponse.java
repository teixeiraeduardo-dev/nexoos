package com.nexoos.search.dto;

import java.util.List;
import java.util.Map;

public record GlobalSearchResponse(
        String query,
        int totalHits,
        Map<SearchResultType, List<SearchResultItem>> groups,
        List<SearchResultItem> allResults
) {
}

