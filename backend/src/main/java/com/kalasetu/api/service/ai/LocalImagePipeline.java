package com.kalasetu.api.service.ai;

import org.springframework.stereotype.Component;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Pure Java2D image analysis and Strategy 2 studio enhancement pipeline.
 * Runs locally with zero external dependencies and preserves textile color accuracy.
 */
@Component
public class LocalImagePipeline {

    public static final double COLOR_DISTANCE_THRESHOLD = 65.0;

    public record LocalMetrics(
            int lightingScore,
            int blurScore,
            int qualityScore,
            boolean backgroundCluttered,
            List<String> dominantColors,
            List<String> issues,
            List<String> tips
    ) {}

    public LocalMetrics analyze(BufferedImage img, String language) {
        int w = img.getWidth();
        int h = img.getHeight();
        int step = Math.max(1, Math.min(w, h) / 160);

        // 1. Brightness histogram & edge variance
        double sumLum = 0;
        int count = 0;
        int[][] gray = new int[(h + step - 1) / step][(w + step - 1) / step];
        Map<Integer, Integer> colorBins = new HashMap<>();

        for (int y = 0, gy = 0; y < h; y += step, gy++) {
            for (int x = 0, gx = 0; x < w; x += step, gx++) {
                int rgb = img.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF;
                int g = (rgb >> 8) & 0xFF;
                int b = rgb & 0xFF;
                int lum = (int) Math.round(0.299 * r + 0.587 * g + 0.114 * b);
                gray[gy][gx] = lum;
                sumLum += lum;
                count++;

                // Sample center 60% for dominant product colors
                if (x > w * 0.2 && x < w * 0.8 && y > h * 0.2 && y < h * 0.8) {
                    int qr = (r / 32) * 32;
                    int qg = (g / 32) * 32;
                    int qb = (b / 32) * 32;
                    int key = (qr << 16) | (qg << 8) | qb;
                    colorBins.merge(key, 1, Integer::sum);
                }
            }
        }

        double meanLum = count == 0 ? 128 : sumLum / count;
        int lightingScore;
        if (meanLum < 55) {
            lightingScore = (int) Math.max(10, Math.round((meanLum / 55.0) * 50));
        } else if (meanLum > 225) {
            lightingScore = (int) Math.max(25, Math.round(((255 - meanLum) / 30.0) * 60));
        } else {
            double dist = Math.abs(meanLum - 140.0);
            lightingScore = (int) Math.max(55, Math.min(98, Math.round(98 - (dist * 0.45))));
        }

        // 2. Blur score via discrete Laplacian variance on subsampled grayscale grid
        double lapSum = 0;
        double lapSqSum = 0;
        int lapCount = 0;
        for (int y = 1; y < gray.length - 1; y++) {
            for (int x = 1; x < gray[0].length - 1; x++) {
                int lap = (4 * gray[y][x]) - gray[y - 1][x] - gray[y + 1][x] - gray[y][x - 1] - gray[y][x + 1];
                lapSum += lap;
                lapSqSum += (double) lap * lap;
                lapCount++;
            }
        }
        double variance = lapCount == 0 ? 0 : (lapSqSum / lapCount) - Math.pow(lapSum / lapCount, 2);
        int blurScore = (int) Math.max(15, Math.min(98, Math.round(Math.sqrt(Math.max(0, variance)) * 2.2)));

        // 3. Simple background clutter heuristic based on border variance
        double borderSum = 0;
        double borderSq = 0;
        int borderN = 0;
        for (int y = 0; y < gray.length; y++) {
            for (int x = 0; x < gray[0].length; x++) {
                boolean isBorder = (y < 2 || y >= gray.length - 2 || x < 2 || x >= gray[0].length - 2);
                if (isBorder) {
                    borderSum += gray[y][x];
                    borderSq += (double) gray[y][x] * gray[y][x];
                    borderN++;
                }
            }
        }
        double borderStd = borderN == 0 ? 0 : Math.sqrt(Math.max(0, (borderSq / borderN) - Math.pow(borderSum / borderN, 2)));
        boolean cluttered = borderStd > 38.0;

        List<String> dominantColors = colorBins.entrySet().stream()
                .sorted(Map.Entry.<Integer, Integer>comparingByValue().reversed())
                .limit(3)
                .map(e -> String.format("#%06X", e.getKey()))
                .toList();

        List<String> issues = new ArrayList<>();
        List<String> tips = new ArrayList<>();
        if (meanLum < 75) {
            issues.add("Photo is too dark / underexposed.");
            tips.add(tip(language, "Move near a bright window or daylight.", "फोटो खिड़की की अच्छी रोशनी में लें।", "ફોટો બારી પાસેના સારા અજવાળામાં લો."));
        } else if (meanLum > 220) {
            issues.add("Photo is slightly overexposed.");
            tips.add(tip(language, "Avoid harsh direct flash or noon glare.", "तेज़ फ्लैश से बचें, नरम दिन की रोशनी का उपयोग करें।", "તેજ ફ્લેશ ટાળો અને હળવા અજવાળામાં ફોટો લો."));
        }
        if (blurScore < 42) {
            issues.add("Photo appears slightly blurry.");
            tips.add(tip(language, "Hold your phone steady and tap to focus.", "फोन स्थिर रखें और उत्पाद पर टैप करके फोकस करें।", "ફોન સ્થિર રાખો અને પ્રોડક્ટ પર ટેપ કરીને ફોકસ કરો."));
        }
        if (cluttered) {
            issues.add("Background looks busy or uneven.");
            tips.add(tip(language, "Place the craft on a plain cloth or wall.", "उत्पाद को सादे कपड़े या साफ दीवार के सामने रखें।", "પ્રોડક્ટને સાદા કપડા કે સાફ દીવાલ સામે મૂકો."));
        }
        if (tips.isEmpty()) {
            tips.add(tip(language, "Good lighting and focus! Ready for studio framing.", "रोशनी और फोकस अच्छा है! यह फोटो तैयार है।", "અજવાળું અને ફોકસ સારું છે! ફોટો તૈયાર છે."));
        }

        int qualityScore = (int) Math.round(lightingScore * 0.45 + blurScore * 0.40 + (cluttered ? 6 : 15));
        qualityScore = Math.max(10, Math.min(99, qualityScore));
        return new LocalMetrics(lightingScore, blurScore, qualityScore, cluttered, dominantColors, issues, tips);
    }

    public BufferedImage enhanceBasic(BufferedImage original, String backdrop, String aspectRatio, int outputSize) {
        int clampedSize = Math.max(512, Math.min(1600, outputSize));
        int[] dims = resolveDimensions(aspectRatio, clampedSize);
        int targetW = dims[0];
        int targetH = dims[1];

        // Step 1: gentle white balance + blended auto-levels contrast stretch
        BufferedImage balanced = applyGentleAutoLevelsAndWhiteBalance(original);

        // Step 2: center-crop to target aspect ratio
        double targetRatio = (double) targetW / targetH;
        double srcRatio = (double) balanced.getWidth() / balanced.getHeight();
        int cropX = 0, cropY = 0, cropW = balanced.getWidth(), cropH = balanced.getHeight();
        if (srcRatio > targetRatio * 1.15) {
            cropW = (int) Math.round(balanced.getHeight() * targetRatio);
            cropX = (balanced.getWidth() - cropW) / 2;
        } else if (srcRatio < targetRatio * 0.85) {
            cropH = (int) Math.round(balanced.getWidth() / targetRatio);
            cropY = (balanced.getHeight() - cropH) / 2;
        }
        BufferedImage cropped = balanced.getSubimage(cropX, cropY, Math.max(1, cropW), Math.max(1, cropH));

        // Step 3: paint flat studio backdrop with consistent margin
        BufferedImage canvas = new BufferedImage(targetW, targetH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = canvas.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);

        Color bg = backdropColor(backdrop);
        g.setColor(bg);
        g.fillRect(0, 0, targetW, targetH);

        int marginX = (int) Math.round(targetW * 0.05);
        int marginY = (int) Math.round(targetH * 0.05);
        int maxDrawW = targetW - 2 * marginX;
        int maxDrawH = targetH - 2 * marginY;

        double scale = Math.min((double) maxDrawW / cropped.getWidth(), (double) maxDrawH / cropped.getHeight());
        int drawW = Math.max(1, (int) Math.round(cropped.getWidth() * scale));
        int drawH = Math.max(1, (int) Math.round(cropped.getHeight() * scale));
        int dx = (targetW - drawW) / 2;
        int dy = (targetH - drawH) / 2;

        g.drawImage(cropped, dx, dy, drawW, drawH, null);
        g.dispose();
        return canvas;
    }

    public boolean checkColorAccuracy(BufferedImage original, BufferedImage enhanced) {
        double[] c1 = avgCenterRgb(original);
        double[] c2 = avgCenterRgb(enhanced);
        double dist = Math.sqrt(
                Math.pow(c1[0] - c2[0], 2) +
                Math.pow(c1[1] - c2[1], 2) +
                Math.pow(c1[2] - c2[2], 2)
        );
        return dist <= COLOR_DISTANCE_THRESHOLD;
    }

    public int[] resolveDimensions(String aspectRatio, int size) {
        String ar = aspectRatio == null ? "1:1" : aspectRatio.trim();
        return switch (ar) {
            case "4:3" -> new int[]{size, (int) Math.round(size * 0.75)};
            case "4:5" -> new int[]{(int) Math.round(size * 0.8), size};
            default -> new int[]{size, size};
        };
    }

    private BufferedImage applyGentleAutoLevelsAndWhiteBalance(BufferedImage src) {
        int w = src.getWidth();
        int h = src.getHeight();
        int[] hist = new int[256];
        double rSum = 0, gSum = 0, bSum = 0;
        long total = (long) w * h;

        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = src.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF;
                int g = (rgb >> 8) & 0xFF;
                int b = rgb & 0xFF;
                rSum += r;
                gSum += g;
                bSum += b;
                int lum = Math.min(255, (int) Math.round(0.299 * r + 0.587 * g + 0.114 * b));
                hist[lum]++;
            }
        }

        // Clamped gray-world white balance gains to preserve textile hues
        double rAvg = Math.max(1, rSum / total);
        double gAvg = Math.max(1, gSum / total);
        double bAvg = Math.max(1, bSum / total);
        double grayAvg = (rAvg + gAvg + bAvg) / 3.0;
        double rGain = clamp(grayAvg / rAvg, 0.88, 1.14);
        double gGain = clamp(grayAvg / gAvg, 0.88, 1.14);
        double bGain = clamp(grayAvg / bAvg, 0.88, 1.14);

        // 2%–98% luminance stretch bounds
        int low = percentile(hist, total, 0.02);
        int high = percentile(hist, total, 0.98);
        double span = Math.max(30.0, high - low);

        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = src.getRGB(x, y);
                double r = ((rgb >> 16) & 0xFF) * rGain;
                double g = ((rgb >> 8) & 0xFF) * gGain;
                double b = (rgb & 0xFF) * bGain;

                // Blend 65% gentle stretch with 35% original to avoid clipping fabric colors
                double sr = clamp(((r - low) * 255.0) / span, 0, 255);
                double sg = clamp(((g - low) * 255.0) / span, 0, 255);
                double sb = clamp(((b - low) * 255.0) / span, 0, 255);

                int fr = (int) Math.round(clamp(0.65 * sr + 0.35 * r, 0, 255));
                int fg = (int) Math.round(clamp(0.65 * sg + 0.35 * g, 0, 255));
                int fb = (int) Math.round(clamp(0.65 * sb + 0.35 * b, 0, 255));
                out.setRGB(x, y, (fr << 16) | (fg << 8) | fb);
            }
        }
        return out;
    }

    private double[] avgCenterRgb(BufferedImage img) {
        int x0 = (int) (img.getWidth() * 0.25);
        int x1 = (int) (img.getWidth() * 0.75);
        int y0 = (int) (img.getHeight() * 0.25);
        int y1 = (int) (img.getHeight() * 0.75);
        double r = 0, g = 0, b = 0;
        int n = 0;
        for (int y = y0; y < y1; y += 2) {
            for (int x = x0; x < x1; x += 2) {
                int rgb = img.getRGB(x, y);
                r += (rgb >> 16) & 0xFF;
                g += (rgb >> 8) & 0xFF;
                b += rgb & 0xFF;
                n++;
            }
        }
        return n == 0 ? new double[]{128, 128, 128} : new double[]{r / n, g / n, b / n};
    }

    private int percentile(int[] hist, long total, double pct) {
        long target = Math.round(total * pct);
        long acc = 0;
        for (int i = 0; i < 256; i++) {
            acc += hist[i];
            if (acc >= target) return i;
        }
        return 255;
    }

    private Color backdropColor(String backdrop) {
        if (backdrop == null) return Color.WHITE;
        return switch (backdrop.trim().toLowerCase()) {
            case "stone" -> new Color(0xEA, 0xE6, 0xE1);
            case "linen" -> new Color(0xF3, 0xEE, 0xE5);
            case "ice" -> new Color(0xED, 0xF2, 0xF7);
            default -> Color.WHITE;
        };
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private String tip(String lang, String en, String hi, String gu) {
        if ("hi".equalsIgnoreCase(lang)) return hi;
        if ("gu".equalsIgnoreCase(lang)) return gu;
        return en;
    }
}
