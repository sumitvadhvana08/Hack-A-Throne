package com.kalasetu.api.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Loads lifestyle scene recipes from classpath:prompts/scene-recipes.json so scene selection
 * stays declarative and easy to tune without editing Java code paths.
 */
@Slf4j
@Service
public class SceneRecipeLoader {

    public record SceneRecipe(
            String id,
            List<String> keywords,
            String scene,
            String mustStayVisible,
            boolean allowPeopleIfEnabled,
            boolean safeForAuto
    ) {
        public String toSceneDirection() {
            return scene + " CRITICAL VISIBILITY RULE: " + mustStayVisible;
        }
    }

    private final List<SceneRecipe> recipes;

    public SceneRecipeLoader(ObjectMapper objectMapper) {
        this.recipes = loadRecipes(objectMapper);
    }

    public List<SceneRecipe> getAllRecipes() {
        return recipes;
    }

    /**
     * Resolves a recipe strictly from Stage A's visible productType (and optional detectedCategory fallback),
     * NEVER from the user's untrusted dropdown categoryHint.
     */
    public Optional<SceneRecipe> match(String productType, String detectedCategory) {
        String pt = productType == null ? "" : productType.toLowerCase(Locale.ROOT).trim();
        for (SceneRecipe recipe : recipes) {
            for (String kw : recipe.keywords()) {
                if (containsWholeWordOrPhrase(pt, kw.toLowerCase(Locale.ROOT))) {
                    return Optional.of(recipe);
                }
            }
        }
        String cat = detectedCategory == null ? "" : detectedCategory.toLowerCase(Locale.ROOT).trim();
        return switch (cat) {
            case "textile" -> findById("textile_saree_dupatta");
            case "jewelry" -> findById("jewelry");
            case "wood" -> findById("wooden_toy_carved_decor");
            default -> Optional.empty();
        };
    }

    private Optional<SceneRecipe> findById(String id) {
        return recipes.stream().filter(r -> r.id().equals(id)).findFirst();
    }

    private boolean containsWholeWordOrPhrase(String haystack, String needle) {
        if (haystack.isBlank() || needle.isBlank()) return false;
        int idx = haystack.indexOf(needle);
        while (idx >= 0) {
            boolean leftOk = idx == 0 || !Character.isLetterOrDigit(haystack.charAt(idx - 1));
            int end = idx + needle.length();
            boolean rightOk = end >= haystack.length() || !Character.isLetterOrDigit(haystack.charAt(end));
            if (leftOk && rightOk) return true;
            idx = haystack.indexOf(needle, idx + 1);
        }
        return false;
    }

    private List<SceneRecipe> loadRecipes(ObjectMapper mapper) {
        try (InputStream is = new ClassPathResource("prompts/scene-recipes.json").getInputStream()) {
            String json = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            JsonNode root = mapper.readTree(json);
            List<SceneRecipe> out = new ArrayList<>();
            for (JsonNode n : root.path("recipes")) {
                List<String> kws = new ArrayList<>();
                for (JsonNode k : n.path("keywords")) {
                    String s = k.asText("").trim();
                    if (!s.isBlank()) kws.add(s);
                }
                out.add(new SceneRecipe(
                        n.path("id").asText("unknown"),
                        List.copyOf(kws),
                        n.path("scene").asText(""),
                        n.path("mustStayVisible").asText(""),
                        n.path("allowPeopleIfEnabled").asBoolean(false),
                        n.path("safeForAuto").asBoolean(false)
                ));
            }
            return List.copyOf(out);
        } catch (Exception ex) {
            log.warn("Could not load prompts/scene-recipes.json ({}), falling back to STUDIO only", ex.getClass().getSimpleName());
            return List.of();
        }
    }
}
