package com.kalasetu.api.service.ai;

import org.springframework.stereotype.Component;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;

/**
 * Stage C mandatory verification gate comparing original vs. enhanced product image
 * using aspect ratio, CIELAB center-region color distance (delta E), and 64-bit dHash
 * perceptual hash distance so an unrelated object (e.g. sweater instead of vase) is rejected.
 */
@Component
public class ImageVerificationGate {

    public static final double MAX_CIELAB_DELTA_E = 18.0;
    public static final int MAX_DHASH_DISTANCE = 18;
    public static final double MAX_ASPECT_DRIFT = 0.08;

    public record VerificationResult(
            boolean passed,
            double colorDistanceDeltaE,
            int hashDistance,
            boolean aspectOk,
            String reason
    ) {}

    public VerificationResult verify(BufferedImage original, BufferedImage candidate, String requestedAspectRatio) {
        if (original == null || candidate == null || candidate.getWidth() < 64 || candidate.getHeight() < 64) {
            return new VerificationResult(false, 999.0, 64, false, "Output image is missing or too small.");
        }

        double expectedRatio = targetAspectRatio(requestedAspectRatio);
        double actualRatio = (double) candidate.getWidth() / candidate.getHeight();
        boolean aspectOk = Math.abs(actualRatio - expectedRatio) <= (expectedRatio * MAX_ASPECT_DRIFT);

        double deltaE = computeCenterDeltaE(original, candidate);
        BufferedImage c1 = cropCenter(original, 0.72);
        BufferedImage c2 = cropCenter(candidate, 0.72);
        int hDist = Long.bitCount(computeDHash(c1) ^ computeDHash(c2));
        int vDist = Long.bitCount(computeVHash(c1) ^ computeVHash(c2));
        int hashDist = Math.max(hDist, vDist);

        if (!aspectOk) {
            return new VerificationResult(false, round2(deltaE), hashDist, false, "Output aspect ratio did not match request.");
        }
        if (deltaE > MAX_CIELAB_DELTA_E) {
            return new VerificationResult(false, round2(deltaE), hashDist, true,
                    "Product color shifted too far (deltaE=" + round2(deltaE) + " > " + MAX_CIELAB_DELTA_E + ").");
        }
        if (hashDist > MAX_DHASH_DISTANCE) {
            return new VerificationResult(false, round2(deltaE), hashDist, true,
                    "Product structure/pattern changed too far (dHash=" + hashDist + " > " + MAX_DHASH_DISTANCE + ").");
        }
        return new VerificationResult(true, round2(deltaE), hashDist, true, "OK");
    }

    public double computeCenterDeltaE(BufferedImage img1, BufferedImage img2) {
        double[] lab1 = rgbToLab(avgCenterRgb(img1));
        double[] lab2 = rgbToLab(avgCenterRgb(img2));
        return Math.sqrt(
                Math.pow(lab1[0] - lab2[0], 2) +
                Math.pow(lab1[1] - lab2[1], 2) +
                Math.pow(lab1[2] - lab2[2], 2)
        );
    }

    public long computeDHash(BufferedImage src) {
        // Resize to 9x8 grayscale for 64-bit horizontal gradient difference hash
        BufferedImage small = new BufferedImage(9, 8, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = small.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, 9, 8, null);
        g.dispose();

        long hash = 0L;
        int bit = 0;
        for (int y = 0; y < 8; y++) {
            for (int x = 0; x < 8; x++) {
                int left = luminance(small.getRGB(x, y));
                int right = luminance(small.getRGB(x + 1, y));
                if (left > right) {
                    hash |= (1L << bit);
                }
                bit++;
            }
        }
        return hash;
    }

    public long computeVHash(BufferedImage src) {
        // Resize to 8x9 grayscale for 64-bit vertical gradient difference hash
        BufferedImage small = new BufferedImage(8, 9, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = small.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, 8, 9, null);
        g.dispose();

        long hash = 0L;
        int bit = 0;
        for (int y = 0; y < 8; y++) {
            for (int x = 0; x < 8; x++) {
                int top = luminance(small.getRGB(x, y));
                int bottom = luminance(small.getRGB(x, y + 1));
                if (top > bottom) {
                    hash |= (1L << bit);
                }
                bit++;
            }
        }
        return hash;
    }

    private BufferedImage cropCenter(BufferedImage img, double fraction) {
        int cw = Math.max(8, (int) Math.round(img.getWidth() * fraction));
        int ch = Math.max(8, (int) Math.round(img.getHeight() * fraction));
        int x = Math.max(0, (img.getWidth() - cw) / 2);
        int y = Math.max(0, (img.getHeight() - ch) / 2);
        return img.getSubimage(x, y, cw, ch);
    }

    private double[] avgCenterRgb(BufferedImage img) {
        BufferedImage center = cropCenter(img, 0.50);
        double r = 0, g = 0, b = 0;
        int n = 0;
        for (int y = 0; y < center.getHeight(); y += 2) {
            for (int x = 0; x < center.getWidth(); x += 2) {
                int rgb = center.getRGB(x, y);
                r += (rgb >> 16) & 0xFF;
                g += (rgb >> 8) & 0xFF;
                b += rgb & 0xFF;
                n++;
            }
        }
        return n == 0 ? new double[]{128, 128, 128} : new double[]{r / n, g / n, b / n};
    }

    private double[] rgbToLab(double[] rgb) {
        double r = pivotRgb(rgb[0] / 255.0);
        double g = pivotRgb(rgb[1] / 255.0);
        double b = pivotRgb(rgb[2] / 255.0);

        // sRGB -> XYZ (D65)
        double x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
        double y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.00000;
        double z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;

        double fx = pivotXyz(x);
        double fy = pivotXyz(y);
        double fz = pivotXyz(z);

        double l = Math.max(0, 116 * fy - 16);
        double a = 500 * (fx - fy);
        double bl = 200 * (fy - fz);
        return new double[]{l, a, bl};
    }

    private double pivotRgb(double c) {
        return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92;
    }

    private double pivotXyz(double t) {
        return t > 0.008856 ? Math.cbrt(t) : (7.787 * t) + (16.0 / 116.0);
    }

    private int luminance(int rgb) {
        int r = (rgb >> 16) & 0xFF;
        int g = (rgb >> 8) & 0xFF;
        int b = rgb & 0xFF;
        return (int) Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    }

    private double targetAspectRatio(String ar) {
        if (ar == null) return 1.0;
        return switch (ar.trim()) {
            case "4:3" -> 4.0 / 3.0;
            case "4:5" -> 4.0 / 5.0;
            default -> 1.0;
        };
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
