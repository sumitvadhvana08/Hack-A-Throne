package com.kalasetu.api.service.ai;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.exception.BadRequestException;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import java.util.UUID;

/**
 * Stores original and enhanced images on local disk under {uploadDir}/{userId}/{uuid}.{ext}.
 * Strictly blocks path traversal.
 */
@Service
public class LocalImageStorageService implements ImageStorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");

    private final Path rootDir;

    public LocalImageStorageService(AiProperties aiProperties) {
        String configured = aiProperties.getUploadDir() == null || aiProperties.getUploadDir().isBlank()
                ? "uploads"
                : aiProperties.getUploadDir().trim();
        this.rootDir = Paths.get(configured).toAbsolutePath().normalize();
    }

    @Override
    public String store(Long userId, byte[] bytes, String extension) {
        if (bytes == null || bytes.length == 0) {
            throw new BadRequestException("Cannot store an empty image.");
        }
        String ext = normalizeExtension(extension);
        String userFolder = (userId == null ? "anon" : String.valueOf(Math.abs(userId)));
        String filename = UUID.randomUUID().toString().replace("-", "") + "." + ext;

        Path targetDir = rootDir.resolve(userFolder).normalize();
        Path targetFile = targetDir.resolve(filename).normalize();
        if (!targetFile.startsWith(rootDir)) {
            throw new BadRequestException("Invalid upload path.");
        }

        try {
            Files.createDirectories(targetDir);
            Files.write(targetFile, bytes);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist image file.", ex);
        }
        return "/uploads/" + userFolder + "/" + filename;
    }

    public Path getRootDir() {
        return rootDir;
    }

    private String normalizeExtension(String raw) {
        String cleaned = raw == null ? "jpg" : raw.trim().toLowerCase().replace(".", "");
        if (!ALLOWED_EXTENSIONS.contains(cleaned)) {
            throw new BadRequestException("Unsupported image extension: " + cleaned);
        }
        return cleaned;
    }
}
