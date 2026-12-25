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

    /**
     * Composites a transparent ARGB product cutout (from Tier 2 rembg or flood-fill)
     * onto a subtle radial-gradient studio backdrop with 8-10% margin and soft contact shadow.
     */
    public BufferedImage composeStudioFromAlpha(BufferedImage rgba, String backdrop, String aspectRatio, int outputSize) {
        int clampedSize = Math.max(512, Math.min(2048, outputSize));
        int[] dims = resolveDimensions(aspectRatio, clampedSize);
        int targetW = dims[0];
        int targetH = dims[1];

        BufferedImage tight = cropToAlphaBounds(rgba);
        BufferedImage canvas = new BufferedImage(targetW, targetH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = canvas.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        // Subtle radial gradient studio backdrop (brighter center, gently shaded edges)
        Color centerColor = backdropColor(backdrop);
        Color edgeColor = new Color(
                Math.max(0, centerColor.getRed() - 14),
                Math.max(0, centerColor.getGreen() - 14),
                Math.max(0, centerColor.getBlue() - 14)
        );
        java.awt.RadialGradientPaint paint = new java.awt.RadialGradientPaint(
                targetW / 2.0f, targetH * 0.45f,
                Math.max(targetW, targetH) * 0.72f,
                new float[]{0.0f, 1.0f},
                new Color[]{centerColor, edgeColor}
        );
        g.setPaint(paint);
        g.fillRect(0, 0, targetW, targetH);

        int marginX = (int) Math.round(targetW * 0.09);
        int marginY = (int) Math.round(targetH * 0.09);
        int maxDrawW = targetW - 2 * marginX;
        int maxDrawH = targetH - 2 * marginY;

        double scale = Math.min((double) maxDrawW / tight.getWidth(), (double) maxDrawH / tight.getHeight());
        int drawW = Math.max(1, (int) Math.round(tight.getWidth() * scale));
        int drawH = Math.max(1, (int) Math.round(tight.getHeight() * scale));
        int dx = (targetW - drawW) / 2;
        int dy = (targetH - drawH) / 2;

        // Soft elliptical contact shadow beneath product base
        g.setColor(new Color(0, 0, 0, 28));
        int shadowW = (int) Math.round(drawW * 0.58);
        int shadowH = Math.max(10, (int) Math.round(targetH * 0.026));
        g.fillOval((targetW - shadowW) / 2, Math.min(targetH - shadowH - 4, dy + drawH - shadowH / 2), shadowW, shadowH);

        g.drawImage(tight, dx, dy, drawW, drawH, null);
        g.dispose();
        return canvas;
    }

    private BufferedImage cropToAlphaBounds(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();
        int minX = w, minY = h, maxX = -1, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int alpha = (img.getRGB(x, y) >> 24) & 0xFF;
                if (alpha > 20) {
                    if (x < minX) minX = x;
                    if (y < minY) minY = y;
                    if (x > maxX) maxX = x;
                    if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX <= minX || maxY <= minY) return img;
        return img.getSubimage(minX, minY, (maxX - minX) + 1, (maxY - minY) + 1);
    }

    public record StageDOutcome(BufferedImage image, String method, boolean backgroundRemoved, List<String> notes) {}

    /**
     * Stage D: Safe product-preserving enhancement.
     * - Uniform border background -> border-seeded flood-fill cutout + feathered edge + soft drop shadow (java_cutout).
     * - Complex background -> never fakes a cutout; runs gentle auto-levels, white balance, and studio framing (java_basic).
     */
    public StageDOutcome enhanceWithSafeCutout(BufferedImage original, String backdrop, String aspectRatio, int outputSize) {
        int clampedSize = Math.max(512, Math.min(1600, outputSize));
        int[] dims = resolveDimensions(aspectRatio, clampedSize);
        int targetW = dims[0];
        int targetH = dims[1];

        BufferedImage balanced = applyGentleAutoLevelsAndWhiteBalance(original);
        BorderStats border = sampleBorder(balanced);
        List<String> notes = new ArrayList<>();

        boolean uniformBg = border.stdDev() <= 28.0;
        BufferedImage foreground = balanced;
        String method = "java_basic";
        boolean bgRemoved = false;

        if (uniformBg) {
            double cutoutTol = Math.max(14.0, Math.min(36.0, 14.0 + border.stdDev() * 1.1));
            BufferedImage cutout = floodFillCutout(balanced, border.r(), border.g(), border.b(), cutoutTol);
            if (cutout != null) {
                foreground = cropToAlphaBounds(cutout);
                method = "java_cutout";
                bgRemoved = true;
                notes.add("Clean studio cutout applied from uniform background with soft drop shadow.");
            } else {
                notes.add("Background could not be cleanly separated; applied safe basic enhancement.");
            }
        } else {
            notes.add("Complex background detected; kept original product framing with lighting & white-balance enhancement.");
        }

        // Paint seamless studio backdrop
        BufferedImage canvas = new BufferedImage(targetW, targetH, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = canvas.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        g.setColor(backdropColor(backdrop));
        g.fillRect(0, 0, targetW, targetH);

        int marginX = (int) Math.round(targetW * 0.08);
        int marginY = (int) Math.round(targetH * 0.08);
        int maxDrawW = targetW - 2 * marginX;
        int maxDrawH = targetH - 2 * marginY;

        double scale = Math.min((double) maxDrawW / foreground.getWidth(), (double) maxDrawH / foreground.getHeight());
        int drawW = Math.max(1, (int) Math.round(foreground.getWidth() * scale));
        int drawH = Math.max(1, (int) Math.round(foreground.getHeight() * scale));
        int dx = (targetW - drawW) / 2;
        int dy = (targetH - drawH) / 2;

        if (bgRemoved) {
            // Subtle elliptical contact shadow beneath the product
            g.setColor(new Color(0, 0, 0, 26));
            int shadowW = (int) Math.round(drawW * 0.56);
            int shadowH = Math.max(8, (int) Math.round(targetH * 0.028));
            g.fillOval((targetW - shadowW) / 2, Math.min(targetH - shadowH - 4, dy + drawH - shadowH / 2), shadowW, shadowH);
        }

        g.drawImage(foreground, dx, dy, drawW, drawH, null);
        g.dispose();
        return new StageDOutcome(canvas, method, bgRemoved, notes);
    }

    private record BorderStats(double r, double g, double b, double stdDev) {}

    private BorderStats sampleBorder(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();
        double rSum = 0, gSum = 0, bSum = 0, lumSum = 0, lumSqSum = 0;
        int n = 0;
        for (int x = 0; x < w; x += Math.max(1, w / 80)) {
            for (int y : new int[]{0, Math.min(h - 1, 2), Math.max(0, h - 3), h - 1}) {
                int rgb = img.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF, g = (rgb >> 8) & 0xFF, b = rgb & 0xFF;
                double lum = 0.299 * r + 0.587 * g + 0.114 * b;
                rSum += r; gSum += g; bSum += b;
                lumSum += lum; lumSqSum += lum * lum;
                n++;
            }
        }
        if (n == 0) return new BorderStats(240, 240, 240, 50);
        double meanLum = lumSum / n;
        double std = Math.sqrt(Math.max(0, (lumSqSum / n) - meanLum * meanLum));
        return new BorderStats(rSum / n, gSum / n, bSum / n, std);
    }

    private BufferedImage floodFillCutout(BufferedImage src, double bgR, double bgG, double bgB, double tol) {
        int w = src.getWidth();
        int h = src.getHeight();
        boolean[] bgMask = new boolean[w * h];
        java.util.ArrayDeque<Integer> queue = new java.util.ArrayDeque<>();

        for (int x = 0; x < w; x++) {
            queue.add(x);
            queue.add((h - 1) * w + x);
        }
        for (int y = 0; y < h; y++) {
            queue.add(y * w);
            queue.add(y * w + (w - 1));
        }

        double tolSq = tol * tol * 3.0;
        int bgCount = 0;
        while (!queue.isEmpty()) {
            int idx = queue.poll();
            if (bgMask[idx]) continue;
            int x = idx % w;
            int y = idx / w;
            int rgb = src.getRGB(x, y);
            double dr = ((rgb >> 16) & 0xFF) - bgR;
            double dg = ((rgb >> 8) & 0xFF) - bgG;
            double db = (rgb & 0xFF) - bgB;
            if ((dr * dr + dg * dg + db * db) > tolSq) continue;

            bgMask[idx] = true;
            bgCount++;
            if (x > 0 && !bgMask[idx - 1]) queue.add(idx - 1);
            if (x + 1 < w && !bgMask[idx + 1]) queue.add(idx + 1);
            if (y > 0 && !bgMask[idx - w]) queue.add(idx - w);
            if (y + 1 < h && !bgMask[idx + w]) queue.add(idx + w);
        }

        double bgRatio = (double) bgCount / (w * h);
        // Reject cutout if it removed almost nothing or accidentally ate the whole product
        if (bgRatio < 0.08 || bgRatio > 0.90) {
            return null;
        }

        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int idx = y * w + x;
                if (bgMask[idx]) {
                    out.setRGB(x, y, 0x00000000);
                } else {
                    int rgb = src.getRGB(x, y);
                    // Slight alpha feathering on boundary pixels touching the removed background
                    boolean nearBg = (x > 0 && bgMask[idx - 1]) || (x + 1 < w && bgMask[idx + 1])
                            || (y > 0 && bgMask[idx - w]) || (y + 1 < h && bgMask[idx + w]);
                    int alpha = nearBg ? 210 : 255;
                    out.setRGB(x, y, (alpha << 24) | (rgb & 0x00FFFFFF));
                }
            }
        }
        return out;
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

                // Blend gentle stretch with original; soften stretch on already-bright highlights so
                // off-white ceramic glazes and pale fabrics do not clip into flat pure white.
                double wStretch = (high >= 235) ? 0.25 : 0.65;
                double wOrig = 1.0 - wStretch;
                int fr = (int) Math.round(clamp(wStretch * sr + wOrig * r, 0, 255));
                int fg = (int) Math.round(clamp(wStretch * sg + wOrig * g, 0, 255));
                int fb = (int) Math.round(clamp(wStretch * sb + wOrig * b, 0, 255));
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

    /**
     * Upscales images whose longest side is smaller than targetLongEdge (e.g. 1024px FLUX.2 output -> 1600px)
     * using bicubic interpolation and a gentle unsharp pass to preserve crisp craft edges.
     */
    public BufferedImage upscaleIfNeeded(BufferedImage src, int targetLongEdge) {
        if (src == null) return null;
        int longEdge = Math.max(src.getWidth(), src.getHeight());
        if (longEdge >= targetLongEdge || targetLongEdge <= 0) {
            return src;
        }
        double scale = (double) targetLongEdge / longEdge;
        int nw = Math.max(1, (int) Math.round(src.getWidth() * scale));
        int nh = Math.max(1, (int) Math.round(src.getHeight() * scale));

        BufferedImage scaled = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = scaled.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.drawImage(src, 0, 0, nw, nh, null);
        g.dispose();

        // Subtle 3x3 unsharp kernel so upscaled glaze/weave lines stay crisp without ringing
        float[] sharpen = {
                0.0f, -0.15f, 0.0f,
                -0.15f, 1.60f, -0.15f,
                0.0f, -0.15f, 0.0f
        };
        java.awt.image.ConvolveOp op = new java.awt.image.ConvolveOp(
                new java.awt.image.Kernel(3, 3, sharpen),
                java.awt.image.ConvolveOp.EDGE_NO_OP,
                null
        );
        BufferedImage sharpened = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
        op.filter(scaled, sharpened);
        return sharpened;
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
