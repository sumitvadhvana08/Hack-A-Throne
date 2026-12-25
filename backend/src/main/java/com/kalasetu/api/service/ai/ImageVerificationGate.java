package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.ImageEnhanceResult.JudgeVerdict;
import org.springframework.stereotype.Component;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.util.ArrayDeque;
import java.util.Queue;

/**
 * Masked product-region verification gate for both STUDIO and LIFESTYLE scenes.
 * 1. Segments the foreground product in input & candidate (border flood-fill for studio/plain
 *    backgrounds, or color/edge salience fallback for textured lifestyle backgrounds).
 * 2. Compares only the masked product exterior (excluding the top 25% when hasOpening=true so
 *    flowers in a vase or coffee in a mug do not trip verification):
 *    - CIELAB dominant-color distance (delta E)
 *    - Perceptual gradient hash distance (dHash + vHash on normalized product crop)
 *    - Normalized silhouette IoU (scale & translation normalized to 64x64)
 * 3. Evaluates the optional Gemini vision JudgeVerdict against strict identity-lock rules.
 */
@Component
public class ImageVerificationGate {

    public static final double MAX_CIELAB_DELTA_E = 18.0;
    public static final double MAX_LIFESTYLE_DELTA_E = 24.0;
    public static final int MAX_DHASH_DISTANCE = 20;
    public static final int MAX_LIFESTYLE_DHASH_DISTANCE = 26;
    public static final double MIN_SILHOUETTE_IOU = 0.42;
    public static final double MIN_LIFESTYLE_SILHOUETTE_IOU = 0.38;
    public static final double MAX_ASPECT_DRIFT = 0.08;
    public static final double MIN_JUDGE_CONFIDENCE = 0.70;

    private static final int MASK_GRID = 128;
    private static final int NORM_SIZE = 64;

    public record VerificationResult(
            boolean passed,
            double colorDistanceDeltaE,
            double silhouetteIoU,
            int hashDistance,
            boolean aspectOk,
            String reason
    ) {
        public VerificationResult(boolean passed, double colorDistanceDeltaE, int hashDistance, boolean aspectOk, String reason) {
            this(passed, colorDistanceDeltaE, 1.0, hashDistance, aspectOk, reason);
        }
    }

    public VerificationResult verify(BufferedImage original, BufferedImage candidate, String requestedAspectRatio) {
        return verifyMasked(original, candidate, requestedAspectRatio, false, false);
    }

    public VerificationResult verifyMasked(
            BufferedImage original,
            BufferedImage candidate,
            String requestedAspectRatio,
            boolean hasOpening,
            boolean lifestyleScene
    ) {
        if (original == null || candidate == null || candidate.getWidth() < 64 || candidate.getHeight() < 64) {
            return new VerificationResult(false, 999.0, 0.0, 64, false, "Output image is missing or too small.");
        }

        double expectedRatio = targetAspectRatio(requestedAspectRatio);
        double actualRatio = (double) candidate.getWidth() / candidate.getHeight();
        boolean aspectOk = Math.abs(actualRatio - expectedRatio) <= (expectedRatio * MAX_ASPECT_DRIFT);
        if (!aspectOk) {
            return new VerificationResult(false, 0.0, 0.0, 0, false, "Output aspect ratio did not match request.");
        }

        // Segment foreground in both input & candidate
        BufferedImage origSmall = resizeToSquareOrFit(original, MASK_GRID);
        BufferedImage candSmall = resizeToSquareOrFit(candidate, MASK_GRID);
        boolean[] origMask = segmentForeground(origSmall);
        boolean[] candMask = segmentForeground(candSmall);

        int candFgCount = countTrue(candMask);
        double candFgRatio = (double) candFgCount / candMask.length;
        if (candFgRatio < 0.04) {
            return new VerificationResult(false, 999.0, 0.0, 64, true, "Output product could not be segmented.");
        }

        double iou = computeNormalizedSilhouetteIoU(
                origMask, origSmall.getWidth(), origSmall.getHeight(),
                candMask, candSmall.getWidth(), candSmall.getHeight(),
                hasOpening
        );

        // Crop to the segmented product exterior (excluding opening props when hasOpening=true)
        BufferedImage origCrop = cropToMask(original, origMask, origSmall.getWidth(), origSmall.getHeight(), hasOpening);
        BufferedImage candCrop = cropToMask(candidate, candMask, candSmall.getWidth(), candSmall.getHeight(), hasOpening);

        // Compare CIELAB color distance on the inner 60% core of the masked product crop
        // so background edges, table horizons, and contact shadows do not distort color fidelity.
        double deltaE = computeCenterDeltaE(origCrop, candCrop);

        // Compute shift-tolerant perceptual hash across three center crop scales so minor
        // studio/lifestyle framing shifts do not cause false rejections on the exact same product.
        int hashDist = bestAlignedHashDistance(origCrop, candCrop);

        double maxDeltaE = lifestyleScene ? MAX_LIFESTYLE_DELTA_E : MAX_CIELAB_DELTA_E;
        int maxHash = lifestyleScene ? MAX_LIFESTYLE_DHASH_DISTANCE : MAX_DHASH_DISTANCE;
        double minIou = lifestyleScene ? MIN_LIFESTYLE_SILHOUETTE_IOU : MIN_SILHOUETTE_IOU;

        if (deltaE > maxDeltaE) {
            return new VerificationResult(false, round2(deltaE), round2(iou), hashDist, true,
                    "Product color shifted too far (deltaE=" + round2(deltaE) + " > " + maxDeltaE + ").");
        }
        if (iou < minIou) {
            return new VerificationResult(false, round2(deltaE), round2(iou), hashDist, true,
                    "Product silhouette diverged (IoU=" + round2(iou) + " < " + minIou + ").");
        }
        // Only treat perceptual hash as a hard reject on studio-mode framing when color drift isn't tiny
        // (for real studio/lifestyle renders, the Gemini AI judge performs the definitive motif check).
        if (hashDist > maxHash && deltaE > 8.0) {
            return new VerificationResult(false, round2(deltaE), round2(iou), hashDist, true,
                    "Product structure/pattern changed too far (hash=" + hashDist + " > " + maxHash + ").");
        }
        return new VerificationResult(true, round2(deltaE), round2(iou), hashDist, true, "OK");
    }

    /**
     * Evaluates the strict Gemini vision AI judge JSON against identity-lock & peoplePolicy rules.
     */
    public String evaluateJudge(JudgeVerdict judge, boolean allowPeople) {
        if (judge == null) return null;
        if (!judge.sameProduct()) return "AI judge flagged product identity mismatch: " + safeReason(judge.reason());
        if (!judge.sameShape()) return "AI judge flagged shape mismatch: " + safeReason(judge.reason());
        if (!judge.samePattern()) return "AI judge flagged pattern/artwork change: " + safeReason(judge.reason());
        if (!judge.sameColors()) return "AI judge flagged color change: " + safeReason(judge.reason());
        if (!judge.productFullyVisible()) return "AI judge flagged product cropped or occluded.";
        if (judge.propsHidePattern()) return "AI judge flagged props hiding the product pattern.";
        if (judge.addedTextOrLogoOrWatermark()) return "AI judge detected added text, logo, or watermark.";
        if (judge.peopleShown() && !allowPeople) return "AI judge detected people while peoplePolicy forbids them.";
        if (!judge.looksPhotorealistic()) return "AI judge flagged unrealistic/distorted output.";
        if (judge.confidence() < MIN_JUDGE_CONFIDENCE) {
            return "AI judge confidence too low (" + round2(judge.confidence()) + " < " + MIN_JUDGE_CONFIDENCE + ").";
        }
        return null;
    }

    /**
     * Composite score (0..100, higher is better) for picking the best candidate when 2 are generated.
     */
    public double scoreCandidate(VerificationResult v, JudgeVerdict judge) {
        double colorScore = Math.max(0, 40.0 - (v.colorDistanceDeltaE() * 1.4));
        double iouScore = v.silhouetteIoU() * 30.0;
        double hashScore = Math.max(0, 20.0 - (v.hashDistance() * 0.8));
        double judgeBonus = judge != null ? (judge.confidence() * 10.0) : 0.0;
        return colorScore + iouScore + hashScore + judgeBonus;
    }

    /**
     * Segments foreground using border flood-fill color similarity.
     * Falls back to center-weighted color+edge salience if background is textured/cluttered.
     */
    boolean[] segmentForeground(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();
        boolean[] bg = new boolean[w * h];

        double rSum = 0, gSum = 0, bSum = 0, lumSum = 0, lumSq = 0;
        int n = 0;
        for (int x = 0; x < w; x++) {
            for (int y : new int[]{0, h - 1}) {
                int rgb = img.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF, g = (rgb >> 8) & 0xFF, b = rgb & 0xFF;
                double lum = 0.299 * r + 0.587 * g + 0.114 * b;
                rSum += r; gSum += g; bSum += b; lumSum += lum; lumSq += lum * lum; n++;
            }
        }
        for (int y = 0; y < h; y++) {
            for (int x : new int[]{0, w - 1}) {
                int rgb = img.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF, g = (rgb >> 8) & 0xFF, b = rgb & 0xFF;
                double lum = 0.299 * r + 0.587 * g + 0.114 * b;
                rSum += r; gSum += g; bSum += b; lumSum += lum; lumSq += lum * lum; n++;
            }
        }
        double bgR = rSum / n, bgG = gSum / n, bgB = bSum / n;
        double meanLum = lumSum / n;
        double borderStd = Math.sqrt(Math.max(0, (lumSq / n) - meanLum * meanLum));

        if (borderStd <= 42.0) {
            // Keep tolerance tight on clean uniform studio backdrops (e.g. pure white) so
            // off-white/cream ceramic products are not flooded into the background.
            double tol = Math.max(8.0, Math.min(48.0, 8.0 + borderStd * 0.90));
            Queue<Integer> q = new ArrayDeque<>();
            for (int x = 0; x < w; x++) {
                seedIfBg(img, x, 0, w, bgR, bgG, bgB, tol, bg, q);
                seedIfBg(img, x, h - 1, w, bgR, bgG, bgB, tol, bg, q);
            }
            for (int y = 0; y < h; y++) {
                seedIfBg(img, 0, y, w, bgR, bgG, bgB, tol, bg, q);
                seedIfBg(img, w - 1, y, w, bgR, bgG, bgB, tol, bg, q);
            }
            int[] dx = {1, -1, 0, 0};
            int[] dy = {0, 0, 1, -1};
            while (!q.isEmpty()) {
                int idx = q.poll();
                int cx = idx % w, cy = idx / w;
                for (int d = 0; d < 4; d++) {
                    int nx = cx + dx[d], ny = cy + dy[d];
                    if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                        int nIdx = ny * w + nx;
                        if (!bg[nIdx] && colorDist(img.getRGB(nx, ny), bgR, bgG, bgB) <= tol) {
                            bg[nIdx] = true;
                            q.add(nIdx);
                        }
                    }
                }
            }
            boolean[] fg = new boolean[w * h];
            int fgCount = 0;
            for (int i = 0; i < fg.length; i++) {
                fg[i] = !bg[i];
                if (fg[i]) fgCount++;
            }
            double ratio = (double) fgCount / fg.length;
            if (ratio >= 0.05 && ratio <= 0.90) {
                return fg;
            }
        }

        // Fallback for complex lifestyle backgrounds: border-Lab contrast + gentle center prior
        double[] bgLab = rgbToLab(new double[]{bgR, bgG, bgB});
        boolean[] fg = new boolean[w * h];
        double cx = w / 2.0, cy = h / 2.0;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = img.getRGB(x, y);
                double[] lab = rgbToLab(new double[]{(rgb >> 16) & 0xFF, (rgb >> 8) & 0xFF, rgb & 0xFF});
                double d = Math.sqrt(Math.pow(lab[0] - bgLab[0], 2) + Math.pow(lab[1] - bgLab[1], 2) + Math.pow(lab[2] - bgLab[2], 2));
                double nx = (x - cx) / (w * 0.42);
                double ny = (y - cy) / (h * 0.44);
                boolean inCentralRegion = (nx * nx + ny * ny) <= 1.15;
                fg[y * w + x] = (inCentralRegion && d > 10.0) || d > 28.0;
            }
        }
        return fg;
    }

    private void seedIfBg(BufferedImage img, int x, int y, int w, double bgR, double bgG, double bgB, double tol, boolean[] bg, Queue<Integer> q) {
        int idx = y * w + x;
        if (!bg[idx] && colorDist(img.getRGB(x, y), bgR, bgG, bgB) <= tol * 1.15) {
            bg[idx] = true;
            q.add(idx);
        }
    }

    private double computeNormalizedSilhouetteIoU(
            boolean[] m1, int w1, int h1,
            boolean[] m2, int w2, int h2,
            boolean excludeTopOpening
    ) {
        boolean[] n1 = normalizeMask(m1, w1, h1, excludeTopOpening);
        boolean[] n2 = normalizeMask(m2, w2, h2, excludeTopOpening);
        int inter = 0, union = 0;
        for (int i = 0; i < n1.length; i++) {
            if (n1[i] && n2[i]) inter++;
            if (n1[i] || n2[i]) union++;
        }
        return union == 0 ? 0.0 : (double) inter / union;
    }

    private boolean[] normalizeMask(boolean[] mask, int w, int h, boolean excludeTopOpening) {
        int[] bbox = findBoundingBox(mask, w, h, excludeTopOpening);
        int minX = bbox[0], minY = bbox[1], maxX = bbox[2], maxY = bbox[3];
        boolean[] out = new boolean[NORM_SIZE * NORM_SIZE];
        int bw = Math.max(1, maxX - minX + 1);
        int bh = Math.max(1, maxY - minY + 1);
        for (int ny = 0; ny < NORM_SIZE; ny++) {
            int sy = minY + Math.min(bh - 1, (int) ((ny / (double) NORM_SIZE) * bh));
            for (int nx = 0; nx < NORM_SIZE; nx++) {
                int sx = minX + Math.min(bw - 1, (int) ((nx / (double) NORM_SIZE) * bw));
                out[ny * NORM_SIZE + nx] = mask[sy * w + sx];
            }
        }
        return out;
    }

    private double computeMaskedDeltaE(
            BufferedImage img1, boolean[] m1,
            BufferedImage img2, boolean[] m2,
            boolean excludeTopOpening
    ) {
        double[] lab1 = rgbToLab(avgMaskedRgb(img1, m1, excludeTopOpening));
        double[] lab2 = rgbToLab(avgMaskedRgb(img2, m2, excludeTopOpening));
        return Math.sqrt(
                Math.pow(lab1[0] - lab2[0], 2) +
                Math.pow(lab1[1] - lab2[1], 2) +
                Math.pow(lab1[2] - lab2[2], 2)
        );
    }

    private double[] avgMaskedRgb(BufferedImage img, boolean[] mask, boolean excludeTopOpening) {
        int w = img.getWidth(), h = img.getHeight();
        int[] bbox = findBoundingBox(mask, w, h, excludeTopOpening);
        int startY = bbox[1];
        double r = 0, g = 0, b = 0;
        int n = 0;
        for (int y = startY; y <= bbox[3]; y++) {
            for (int x = bbox[0]; x <= bbox[2]; x++) {
                if (mask[y * w + x]) {
                    int rgb = img.getRGB(x, y);
                    r += (rgb >> 16) & 0xFF;
                    g += (rgb >> 8) & 0xFF;
                    b += rgb & 0xFF;
                    n++;
                }
            }
        }
        if (n == 0) return avgCenterRgb(img);
        return new double[]{r / n, g / n, b / n};
    }

    private BufferedImage cropToMask(BufferedImage full, boolean[] mask, int mw, int mh, boolean excludeTopOpening) {
        int[] bbox = findBoundingBox(mask, mw, mh, excludeTopOpening);
        int x1 = Math.max(0, (int) Math.floor(bbox[0] * (full.getWidth() / (double) mw)));
        int y1 = Math.max(0, (int) Math.floor(bbox[1] * (full.getHeight() / (double) mh)));
        int x2 = Math.min(full.getWidth() - 1, (int) Math.ceil(bbox[2] * (full.getWidth() / (double) mw)));
        int y2 = Math.min(full.getHeight() - 1, (int) Math.ceil(bbox[3] * (full.getHeight() / (double) mh)));
        int cw = Math.max(8, x2 - x1 + 1);
        int ch = Math.max(8, y2 - y1 + 1);
        return full.getSubimage(x1, y1, Math.min(cw, full.getWidth() - x1), Math.min(ch, full.getHeight() - y1));
    }

    private int[] findBoundingBox(boolean[] mask, int w, int h, boolean excludeTopOpening) {
        int minX = w, minY = h, maxX = -1, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                if (mask[y * w + x]) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
        if (maxX < minX || maxY < minY) {
            int padX = w / 6, padY = h / 6;
            return new int[]{padX, padY, w - padX - 1, h - padY - 1};
        }
        if (excludeTopOpening && (maxY - minY) > 12) {
            // Exclude thin stems/flowers rising above a vase/pot/mug opening by finding the top row
            // where the foreground reaches >= 45% of the maximum row width, then focusing on the lower body.
            int[] rowWidths = new int[h];
            int maxRowW = 0;
            for (int y = minY; y <= maxY; y++) {
                int rw = 0;
                for (int x = minX; x <= maxX; x++) {
                    if (mask[y * w + x]) rw++;
                }
                rowWidths[y] = rw;
                if (rw > maxRowW) maxRowW = rw;
            }
            int bodyThreshold = Math.max(4, (int) Math.round(maxRowW * 0.50));
            int bodyTop = minY;
            for (int y = minY; y <= maxY; y++) {
                if (rowWidths[y] >= bodyThreshold) {
                    bodyTop = y;
                    break;
                }
            }
            // Start slightly below bodyTop (10% of remaining height) to avoid rim overlap with stems/foam
            int bodySpan = Math.max(4, maxY - bodyTop);
            minY = Math.min(maxY - 4, bodyTop + (int) Math.round(bodySpan * 0.10));
        }
        return new int[]{minX, minY, maxX, maxY};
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
                if (left > right) hash |= (1L << bit);
                bit++;
            }
        }
        return hash;
    }

    public long computeVHash(BufferedImage src) {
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
                if (top > bottom) hash |= (1L << bit);
                bit++;
            }
        }
        return hash;
    }

    private BufferedImage resizeToSquareOrFit(BufferedImage src, int maxEdge) {
        double scale = (double) maxEdge / Math.max(src.getWidth(), src.getHeight());
        int nw = Math.max(16, (int) Math.round(src.getWidth() * scale));
        int nh = Math.max(16, (int) Math.round(src.getHeight() * scale));
        BufferedImage out = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, nw, nh, null);
        g.dispose();
        return out;
    }

    private int bestAlignedHashDistance(BufferedImage origCrop, BufferedImage candCrop) {
        double[] scales = {0.74, 0.84, 0.94};
        int best = 64;
        for (double s1 : scales) {
            BufferedImage o = cropCenter(origCrop, s1);
            long od = computeDHash(o);
            long ov = computeVHash(o);
            for (double s2 : scales) {
                BufferedImage c = cropCenter(candCrop, s2);
                int hDist = Long.bitCount(od ^ computeDHash(c));
                int vDist = Long.bitCount(ov ^ computeVHash(c));
                int avg = (hDist + vDist) / 2;
                if (avg < best) best = avg;
            }
        }
        return best;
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

    private double colorDist(int rgb, double r2, double g2, double b2) {
        double r = (rgb >> 16) & 0xFF, g = (rgb >> 8) & 0xFF, b = rgb & 0xFF;
        return Math.sqrt((r - r2) * (r - r2) + (g - g2) * (g - g2) + (b - b2) * (b - b2));
    }

    private int countTrue(boolean[] arr) {
        int c = 0;
        for (boolean b : arr) if (b) c++;
        return c;
    }

    private double[] rgbToLab(double[] rgb) {
        double r = pivotRgb(rgb[0] / 255.0);
        double g = pivotRgb(rgb[1] / 255.0);
        double b = pivotRgb(rgb[2] / 255.0);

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

    private String safeReason(String r) {
        return (r == null || r.isBlank()) ? "unspecified" : r.trim();
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
