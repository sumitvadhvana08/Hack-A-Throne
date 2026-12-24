package com.kalasetu.api.service.ai;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Loads prompt templates from classpath:prompts/*.txt and replaces {{name}} placeholders
 * using plain String.replace() — never String.formatted() / String.format() to avoid "%" errors.
 */
@Service
public class PromptLoader {

    private final ConcurrentHashMap<String, String> cache = new ConcurrentHashMap<>();

    public String load(String templateName, Map<String, String> variables) {
        String template = cache.computeIfAbsent(templateName, this::readFromClasspath);
        String result = template;
        if (variables != null) {
            for (Map.Entry<String, String> entry : variables.entrySet()) {
                String safeVal = entry.getValue() == null ? "" : entry.getValue();
                result = result.replace("{{" + entry.getKey() + "}}", safeVal);
            }
        }
        return result;
    }

    private String readFromClasspath(String templateName) {
        String sanitized = templateName.replaceAll("[^A-Za-z0-9_\\-.]", "");
        ClassPathResource resource = new ClassPathResource("prompts/" + sanitized);
        try (InputStream is = resource.getInputStream()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new IllegalStateException("Prompt template not found: prompts/" + sanitized, ex);
        }
    }
}
