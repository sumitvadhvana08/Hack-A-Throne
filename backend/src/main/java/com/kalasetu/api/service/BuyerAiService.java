package com.kalasetu.api.service;

import java.util.Map;

public interface BuyerAiService {
    Map<String, Object> buyerSearch(String query);
    Map<String, Object> translate(String text, String targetLanguage);
}
