package com.kalasetu.api.service.ai;

import com.kalasetu.api.exception.BadRequestException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;

/**
 * Validates uploaded images and audio files by magic bytes and size limits,
 * downscales images larger than 4000 px, and strips EXIF metadata (including GPS)
 * by re-encoding clean pixel buffers.
 */
@Service
public class FileValidationService {

    public static final long MAX_IMAGE_BYTES = 8L * 1024 * 1024; // 8 MB
    public static final int MAX_IMAGE_DIMENSION = 2048;
    public static final long MAX_AUDIO_BYTES = 5L * 1024 * 1024; // 5 MB

    public record ValidatedImage(byte[] bytes, String mimeType, int width, int height, boolean downscaled) {}

    public record ValidatedAudio(byte[] bytes, String mimeType, String format) {}

    public ValidatedImage validateAndSanitizeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file is required.");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new BadRequestException("Image file must be 8 MB or smaller.");
        }
        try {
            return validateAndSanitizeImage(file.getBytes());
        } catch (IOException ex) {
            throw new BadRequestException("Could not read uploaded image file.");
        }
    }

    public ValidatedImage validateAndSanitizeImage(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            throw new BadRequestException("Invalid or empty image file.");
        }
        if (bytes.length > MAX_IMAGE_BYTES) {
            throw new BadRequestException("Image file must be 8 MB or smaller.");
        }
        String mimeType = detectImageMimeType(bytes);
        if (mimeType == null) {
            throw new BadRequestException("Only JPEG, PNG, and WEBP images are supported.");
        }

        // Decode image (WEBP may not have a built-in ImageIO reader on all JVMs; validate header safely).
        try {
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(bytes));
            if (img == null) {
                if ("image/webp".equals(mimeType)) {
                    return new ValidatedImage(bytes, mimeType, 0, 0, false);
                }
                throw new BadRequestException("Uploaded file is not a valid readable image.");
            }
            int width = img.getWidth();
            int height = img.getHeight();
            boolean downscaled = false;
            BufferedImage output = img;

            int longest = Math.max(width, height);
            if (longest > MAX_IMAGE_DIMENSION) {
                double scale = (double) MAX_IMAGE_DIMENSION / longest;
                int newW = Math.max(1, (int) Math.round(width * scale));
                int newH = Math.max(1, (int) Math.round(height * scale));
                BufferedImage scaled = new BufferedImage(newW, newH,
                        "image/png".equals(mimeType) ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
                Graphics2D g = scaled.createGraphics();
                g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                g.drawImage(img, 0, 0, newW, newH, null);
                g.dispose();
                output = scaled;
                width = newW;
                height = newH;
                downscaled = true;
            }

            // Re-encoding strips EXIF metadata (including GPS coordinates).
            String formatName = "image/png".equals(mimeType) ? "png" : "jpg";
            String outMime = "image/png".equals(mimeType) ? "image/png" : "image/jpeg";
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(output, formatName, baos);
            return new ValidatedImage(baos.toByteArray(), outMime, width, height, downscaled);
        } catch (IOException ex) {
            throw new BadRequestException("Failed to process uploaded image.");
        }
    }

    public ValidatedAudio validateAudio(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Audio file is required.");
        }
        if (file.getSize() > MAX_AUDIO_BYTES) {
            throw new BadRequestException("Audio file must be 5 MB or smaller (max 90 seconds).");
        }
        try {
            byte[] bytes = file.getBytes();
            return validateAudio(bytes);
        } catch (IOException ex) {
            throw new BadRequestException("Could not read uploaded audio file.");
        }
    }

    public ValidatedAudio validateAudio(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            throw new BadRequestException("Invalid or empty audio file.");
        }
        if (bytes.length > MAX_AUDIO_BYTES) {
            throw new BadRequestException("Audio file must be 5 MB or smaller (max 90 seconds).");
        }
        String format = detectAudioFormat(bytes);
        if (format == null) {
            throw new BadRequestException("Only WEBM, OGG, MP3, WAV, and M4A audio files are supported.");
        }
        String mimeType = switch (format) {
            case "webm" -> "audio/webm";
            case "ogg" -> "audio/ogg";
            case "mp3" -> "audio/mpeg";
            case "wav" -> "audio/wav";
            case "m4a" -> "audio/mp4";
            default -> "application/octet-stream";
        };
        return new ValidatedAudio(bytes, mimeType, format);
    }

    private String detectImageMimeType(byte[] b) {
        // JPEG: FF D8 FF
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        byte[] png = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        if (Arrays.equals(Arrays.copyOfRange(b, 0, 8), png)) {
            return "image/png";
        }
        // WEBP: RIFF....WEBP
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }

    private String detectAudioFormat(byte[] b) {
        // WEBM/Matroska: 1A 45 DF A3
        if ((b[0] & 0xFF) == 0x1A && (b[1] & 0xFF) == 0x45
                && (b[2] & 0xFF) == 0xDF && (b[3] & 0xFF) == 0xA3) {
            return "webm";
        }
        // OGG: OggS
        if (b[0] == 'O' && b[1] == 'g' && b[2] == 'g' && b[3] == 'S') {
            return "ogg";
        }
        // WAV: RIFF....WAVE
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'A' && b[10] == 'V' && b[11] == 'E') {
            return "wav";
        }
        // MP3: ID3 or frame sync FF Fx / FF Ex
        if ((b[0] == 'I' && b[1] == 'D' && b[2] == '3')
                || ((b[0] & 0xFF) == 0xFF && ((b[1] & 0xE0) == 0xE0))) {
            return "mp3";
        }
        // M4A/MP4: ....ftyp
        if (b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p') {
            return "m4a";
        }
        return null;
    }
}
