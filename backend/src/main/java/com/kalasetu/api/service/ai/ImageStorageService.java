package com.kalasetu.api.service.ai;

/**
 * Storage abstraction for artisan uploaded and enhanced images.
 * Local disk is the default; S3 or Cloudinary can replace this later.
 */
public interface ImageStorageService {

    /**
     * Persists bytes under {userId}/{uuid}.{ext} and returns the public relative URL (/uploads/...).
     */
    String store(Long userId, byte[] bytes, String extension);
}
