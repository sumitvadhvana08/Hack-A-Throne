package com.kalasetu.api.service;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.fop.apps.FOUserAgent;
import org.apache.fop.apps.Fop;
import org.apache.fop.apps.FopFactory;
import org.apache.fop.apps.FopFactoryBuilder;
import org.apache.fop.apps.MimeConstants;
import org.apache.fop.configuration.Configuration;
import org.apache.fop.configuration.DefaultConfigurationBuilder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.xml.transform.Result;
import javax.xml.transform.Source;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.sax.SAXResult;
import javax.xml.transform.stream.StreamSource;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.List;
import java.util.Locale;

/**
 * Generates true native, vector, selectable-text A4 PDF product specification sheets
 * using Apache FOP (XSL-FO). Never rasterizes pages as screenshots.
 * Embeds Nirmala UI (when available) for full Gujarati, Devanagari, ₹, and Latin shaping.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ProductPdfService {

    private final ProductRepository productRepository;
    private final MarketplaceDtoMapper mapper;
    private final AiProperties aiProperties;

    private volatile FopFactory cachedFopFactory;
    private volatile String activeFontFamily = "Helvetica";

    public record PdfDocument(byte[] bytes, String filename) {}

    @Transactional(readOnly = true)
    public PdfDocument generateProductPdf(Long productId) {
        Product p = productRepository.findById(productId)
                .filter(prod -> prod.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        byte[] bytes = renderProductPdf(p);
        String slug = sanitizeFilename(p.getSku() != null && !p.getSku().isBlank() ? p.getSku() : p.getTitleEn());
        return new PdfDocument(bytes, slug + "-product-details.pdf");
    }

    byte[] renderProductPdf(Product p) {
        try {
            FopFactory fopFactory = getOrInitFopFactory();
            String imageDataUri = resolveImageAsDataUri(p.getImageUrl());
            String foXml = buildFoXml(p, imageDataUri, activeFontFamily);

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            FOUserAgent agent = fopFactory.newFOUserAgent();
            agent.setProducer("KalaSetu Marketplace");
            agent.setAuthor(safeText(p.getArtisanName(), "KalaSetu Artisan"));
            agent.setTitle(safeText(p.getTitleEn(), "Product Specification Sheet"));

            Fop fop = fopFactory.newFop(MimeConstants.MIME_PDF, agent, out);
            Transformer transformer = TransformerFactory.newInstance().newTransformer();
            Source src = new StreamSource(new ByteArrayInputStream(foXml.getBytes(StandardCharsets.UTF_8)));
            Result res = new SAXResult(fop.getDefaultHandler());
            transformer.transform(src, res);
            return out.toByteArray();
        } catch (Exception ex) {
            log.error("Failed to generate PDF for product id={}", p.getId(), ex);
            throw new IllegalStateException("Could not generate product PDF.", ex);
        }
    }

    private FopFactory getOrInitFopFactory() throws Exception {
        FopFactory existing = cachedFopFactory;
        if (existing != null) return existing;
        synchronized (this) {
            if (cachedFopFactory != null) return cachedFopFactory;
            Path fontPath = findIndicFontPath();
            FopFactoryBuilder builder = new FopFactoryBuilder(new File(".").toURI());
            if (fontPath != null) {
                String fontUri = fontPath.toUri().toString();
                String subFontAttr = fontPath.toString().toLowerCase(Locale.ROOT).endsWith(".ttc")
                        ? " sub-font=\"Nirmala UI\""
                        : "";
                String familyName = fontPath.toString().toLowerCase(Locale.ROOT).contains("nirmala")
                        ? "NirmalaUI"
                        : "KalaSetuUnicode";
                String boldFontXml = fontPath.toString().toLowerCase(Locale.ROOT).contains("nirmala")
                        ? """
                                <font embed-url="{{fontUrl}}" sub-font="Nirmala UI Bold" kerning="yes">
                                  <font-triplet name="{{family}}" style="normal" weight="bold"/>
                                </font>
                          """
                        : """
                                <font embed-url="{{fontUrl}}"{{subFont}} kerning="yes">
                                  <font-triplet name="{{family}}" style="normal" weight="bold"/>
                                </font>
                          """;
                String cfgXml = """
                        <fop version="1.0">
                          <renderers>
                            <renderer mime="application/pdf">
                              <fonts>
                                <font embed-url="{{fontUrl}}"{{subFont}} kerning="yes">
                                  <font-triplet name="{{family}}" style="normal" weight="normal"/>
                                  <font-triplet name="{{family}}" style="italic" weight="normal"/>
                                </font>
                        """
                        + boldFontXml
                        + """
                              </fonts>
                            </renderer>
                          </renderers>
                        </fop>
                        """;
                cfgXml = cfgXml
                        .replace("{{fontUrl}}", xmlEsc(fontUri))
                        .replace("{{subFont}}", subFontAttr)
                        .replace("{{family}}", familyName);
                Configuration cfg = new DefaultConfigurationBuilder()
                        .build(new ByteArrayInputStream(cfgXml.getBytes(StandardCharsets.UTF_8)));
                builder.setConfiguration(cfg);
                activeFontFamily = familyName + ", Helvetica, sans-serif";
                log.info("Apache FOP initialized with Unicode Indic font: {}", fontPath);
            } else {
                activeFontFamily = "Helvetica, sans-serif";
                log.warn("No Indic TrueType font found; Apache FOP using Helvetica fallback.");
            }
            cachedFopFactory = builder.build();
            return cachedFopFactory;
        }
    }

    private Path findIndicFontPath() {
        List<String> candidates = List.of(
                "C:\\Windows\\Fonts\\Nirmala.ttc",
                "C:\\Windows\\Fonts\\nirmala.ttf",
                "/usr/share/fonts/truetype/noto/NotoSansGujarati-Regular.ttf",
                "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf",
                "/usr/share/fonts/truetype/freefont/FreeSans.ttf"
        );
        for (String path : candidates) {
            Path p = Paths.get(path);
            if (Files.isRegularFile(p)) {
                return p;
            }
        }
        return null;
    }

    private String resolveImageAsDataUri(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) return null;
        String trimmed = rawUrl.trim();
        if (trimmed.startsWith("data:image/")) {
            return trimmed;
        }
        try {
            byte[] bytes = null;
            String mime = "image/jpeg";
            if (trimmed.startsWith("/uploads/")) {
                String rel = trimmed.substring("/uploads/".length());
                Path root = Paths.get(aiProperties.getUploadDir() == null || aiProperties.getUploadDir().isBlank()
                        ? "uploads" : aiProperties.getUploadDir().trim()).toAbsolutePath().normalize();
                Path resolved = root.resolve(rel).normalize();
                if (resolved.startsWith(root) && Files.isRegularFile(resolved)) {
                    bytes = Files.readAllBytes(resolved);
                    mime = guessImageMime(resolved.toString());
                }
            } else if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
                var client = java.net.http.HttpClient.newBuilder()
                        .connectTimeout(java.time.Duration.ofSeconds(4))
                        .build();
                var req = java.net.http.HttpRequest.newBuilder(URI.create(trimmed))
                        .timeout(java.time.Duration.ofSeconds(6))
                        .GET()
                        .build();
                var resp = client.send(req, java.net.http.HttpResponse.BodyHandlers.ofByteArray());
                if (resp.statusCode() == 200 && resp.body() != null && resp.body().length > 0) {
                    bytes = resp.body();
                    mime = resp.headers().firstValue("Content-Type").orElse(guessImageMime(trimmed));
                    if (mime.contains(";")) mime = mime.substring(0, mime.indexOf(';')).trim();
                }
            } else {
                Path p = Paths.get(trimmed).toAbsolutePath().normalize();
                if (Files.isRegularFile(p)) {
                    bytes = Files.readAllBytes(p);
                    mime = guessImageMime(p.toString());
                }
            }
            if (bytes == null || bytes.length == 0) return null;
            return "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(bytes);
        } catch (Exception ex) {
            log.warn("Could not embed product image in PDF: {}", ex.getClass().getSimpleName());
            return null;
        }
    }

    private String guessImageMime(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/jpeg"; // safe fallback
        return "image/jpeg";
    }

    private String buildFoXml(Product p, String imageDataUri, String fontFamily) {
        String sku = safeText(p.getSku(), "KS-" + p.getId());
        String statusLabel = p.isPublished() ? "PUBLISHED" : "DRAFT";
        String statusBg = p.isPublished() ? "#c6f03a" : "#475569";
        String statusFg = p.isPublished() ? "#0c1a3d" : "#ffffff";

        String category = p.getCategory() != null ? p.getCategory().name().toUpperCase(Locale.ROOT) : "CRAFT";
        String titleEn = safeText(p.getTitleEn(), "Untitled Product");
        String titleHi = safeText(p.getTitleHi(), "");
        boolean showAltTitle = !titleHi.isBlank() && !titleHi.equalsIgnoreCase(titleEn);

        String artisanLine = safeText(p.getArtisanName(), "Artisan")
                + "  |  " + safeText(p.getCluster(), "Independent Cluster")
                + ", " + safeText(p.getState(), "India");

        BigDecimal price = p.getPrice() != null ? p.getPrice() : BigDecimal.ZERO;
        BigDecimal wholesale = price.multiply(new BigDecimal("0.90")).setScale(0, RoundingMode.HALF_UP);
        String priceStr = formatInr(price);
        String wholesaleStr = formatInr(wholesale);

        String descEn = safeText(p.getDescriptionEn(), "");
        String descHi = safeText(p.getDescriptionHi(), "");
        boolean showDescHi = !descHi.isBlank() && !descHi.equals(descEn);

        List<String> materials = mapper.fromJsonList(p.getMaterialsJson());
        List<String> bulletsEn = mapper.fromJsonList(p.getBulletsEnJson());
        List<String> bulletsHi = mapper.fromJsonList(p.getBulletsHiJson());
        List<String> tags = mapper.fromJsonList(p.getTagsJson());

        String imageBlock;
        if (imageDataUri != null) {
            imageBlock = "<fo:block text-align=\"center\" padding=\"2mm\">"
                    + "<fo:external-graphic src=\"url('" + xmlEsc(imageDataUri) + "')\" "
                    + "content-width=\"scale-to-fit\" content-height=\"scale-to-fit\" "
                    + "width=\"74mm\" height=\"66mm\" scaling=\"uniform\"/>"
                    + "</fo:block>";
        } else {
            imageBlock = "<fo:block padding=\"26mm 4mm\" text-align=\"center\" color=\"#64748b\" font-size=\"9.5pt\">"
                    + "Product image unavailable</fo:block>";
        }

        StringBuilder altTitleBlock = new StringBuilder();
        if (showAltTitle) {
            altTitleBlock.append("<fo:block font-size=\"11pt\" color=\"#334155\" margin-top=\"1.5mm\" line-height=\"1.35\">")
                    .append(xmlEsc(titleHi))
                    .append("</fo:block>");
        }

        StringBuilder descBlock = new StringBuilder();
        if (!descEn.isBlank()) {
            descBlock.append("<fo:block font-size=\"9.5pt\" color=\"#1e293b\" line-height=\"1.55\" space-after=\"2.5mm\">")
                    .append(xmlEsc(descEn))
                    .append("</fo:block>");
        }
        if (showDescHi) {
            descBlock.append("<fo:block font-size=\"9.5pt\" color=\"#334155\" line-height=\"1.55\" space-after=\"2mm\">")
                    .append(xmlEsc(descHi))
                    .append("</fo:block>");
        }
        if (descEn.isBlank() && descHi.isBlank()) {
            descBlock.append("<fo:block font-size=\"9.5pt\" color=\"#64748b\">No description provided.</fo:block>");
        }

        List<String> chosenBullets = !bulletsEn.isEmpty() ? bulletsEn : bulletsHi;
        StringBuilder bulletsSection = new StringBuilder();
        if (!chosenBullets.isEmpty()) {
            bulletsSection.append(sectionHeading("Key Highlights"));
            bulletsSection.append("<fo:list-block provisional-distance-between-starts=\"5mm\" provisional-label-separation=\"2mm\" space-after=\"4mm\">");
            for (String b : chosenBullets) {
                if (b == null || b.isBlank()) continue;
                bulletsSection.append("<fo:list-item space-after=\"1.8mm\">")
                        .append("<fo:list-item-label end-indent=\"label-end()\"><fo:block color=\"#0c1a3d\" font-weight=\"bold\">&#x2022;</fo:block></fo:list-item-label>")
                        .append("<fo:list-item-body start-indent=\"body-start()\"><fo:block font-size=\"9.2pt\" color=\"#1e293b\" line-height=\"1.45\">")
                        .append(xmlEsc(b.trim()))
                        .append("</fo:block></fo:list-item-body>")
                        .append("</fo:list-item>");
            }
            bulletsSection.append("</fo:list-block>");
        }

        StringBuilder tagsSection = new StringBuilder();
        if (!tags.isEmpty()) {
            tagsSection.append(sectionHeading("Keywords &amp; Search Tags"));
            tagsSection.append("<fo:block font-size=\"8.8pt\" color=\"#334155\" background-color=\"#f8fafc\" border=\"0.6pt solid #dbe4f0\" padding=\"2.5mm 3mm\" space-after=\"4mm\">");
            tagsSection.append(xmlEsc(String.join("  •  ", tags)));
            tagsSection.append("</fo:block>");
        }

        String specRows = specRow("Category", category, "Materials", materials.isEmpty() ? "—" : String.join(", ", materials))
                + specRow("Color", safeText(p.getColor(), "—"), "Dimensions", safeText(p.getDimensions(), "—"))
                + specRow("Weight", safeText(p.getWeight(), "—"), "Production Lead Time", p.getProductionDays() > 0 ? p.getProductionDays() + " days" : "—")
                + specRow("HSN Code", safeText(p.getHsnCode(), "—"), "GeM Category", safeText(p.getGemCategory(), "—"))
                + specRow("Artisan / Studio", safeText(p.getArtisanName(), "—"), "Origin Cluster", safeText(p.getCluster(), "—") + ", " + safeText(p.getState(), "India"));

        String dateStr = LocalDate.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy"));

        String template = """
                <?xml version="1.0" encoding="UTF-8"?>
                <fo:root xmlns:fo="http://www.w3.org/1999/XSL/Format" font-family="{{fontFamily}}">
                  <fo:layout-master-set>
                    <fo:simple-page-master master-name="A4" page-width="210mm" page-height="297mm"
                                           margin-top="11mm" margin-bottom="12mm" margin-left="14mm" margin-right="14mm">
                      <fo:region-body margin-top="23mm" margin-bottom="11mm"/>
                      <fo:region-before extent="20mm"/>
                      <fo:region-after extent="9mm"/>
                    </fo:simple-page-master>
                  </fo:layout-master-set>

                  <fo:page-sequence master-reference="A4">
                    <fo:static-content flow-name="xsl-region-before">
                      <fo:table table-layout="fixed" width="100%" background-color="#0c1a3d">
                        <fo:table-column column-width="68%"/>
                        <fo:table-column column-width="32%"/>
                        <fo:table-body>
                          <fo:table-row>
                            <fo:table-cell padding="4mm 5mm" display-align="center">
                              <fo:block color="#ffffff" font-size="14pt" font-weight="bold">KalaSetu Marketplace</fo:block>
                              <fo:block color="#c6f03a" font-size="8pt" margin-top="0.8mm">PRODUCT SPECIFICATION SHEET</fo:block>
                            </fo:table-cell>
                            <fo:table-cell padding="4mm 5mm" text-align="right" display-align="center">
                              <fo:block color="#e2e8f0" font-size="8.5pt" font-weight="bold">SKU: {{sku}}</fo:block>
                              <fo:block margin-top="1.5mm">
                                <fo:inline background-color="{{statusBg}}" color="{{statusFg}}" font-size="7.2pt" font-weight="bold" padding="1mm 2.5mm">{{statusLabel}}</fo:inline>
                              </fo:block>
                            </fo:table-cell>
                          </fo:table-row>
                        </fo:table-body>
                      </fo:table>
                    </fo:static-content>

                    <fo:static-content flow-name="xsl-region-after">
                      <fo:block border-top="0.6pt solid #cbd5e1" padding-top="2mm">
                        <fo:table table-layout="fixed" width="100%">
                          <fo:table-column column-width="78%"/>
                          <fo:table-column column-width="22%"/>
                          <fo:table-body>
                            <fo:table-row>
                              <fo:table-cell>
                                <fo:block font-size="7.5pt" color="#64748b">Generated via KalaSetu Artisan Studio on {{dateStr}}. Prices &amp; availability subject to confirmation.</fo:block>
                              </fo:table-cell>
                              <fo:table-cell text-align="right">
                                <fo:block font-size="7.5pt" color="#475569" font-weight="bold">Page <fo:page-number/> of <fo:page-number-citation ref-id="end-of-doc"/></fo:block>
                              </fo:table-cell>
                            </fo:table-row>
                          </fo:table-body>
                        </fo:table>
                      </fo:block>
                    </fo:static-content>

                    <fo:flow flow-name="xsl-region-body">
                      <!-- Top Hero: Original Product Image + Title + Pricing Matrix -->
                      <fo:table table-layout="fixed" width="100%" space-after="4mm">
                        <fo:table-column column-width="80mm"/>
                        <fo:table-column column-width="5mm"/>
                        <fo:table-column column-width="97mm"/>
                        <fo:table-body>
                          <fo:table-row>
                            <fo:table-cell border="0.8pt solid #dbe4f0" background-color="#f8fafc" display-align="center">
                              {{imageBlock}}
                            </fo:table-cell>
                            <fo:table-cell><fo:block/></fo:table-cell>
                            <fo:table-cell display-align="before">
                              <fo:block>
                                <fo:inline background-color="#eff6ff" color="#1d4ed8" font-size="7.5pt" font-weight="bold" padding="1mm 2.5mm">{{category}}</fo:inline>
                              </fo:block>
                              <fo:block font-size="16pt" font-weight="bold" color="#0c1a3d" margin-top="2.5mm" line-height="1.25">{{titleEn}}</fo:block>
                              {{altTitleBlock}}
                              <fo:block font-size="8.8pt" color="#64748b" margin-top="2.5mm" space-after="4mm">{{artisanLine}}</fo:block>

                              <fo:table table-layout="fixed" width="100%">
                                <fo:table-column column-width="48%"/>
                                <fo:table-column column-width="4%"/>
                                <fo:table-column column-width="48%"/>
                                <fo:table-body>
                                  <fo:table-row>
                                    <fo:table-cell border="0.7pt solid #cbd5e1" background-color="#f8fafc" padding="3mm">
                                      <fo:block font-size="7pt" font-weight="bold" color="#64748b">SELLING PRICE</fo:block>
                                      <fo:block font-size="14pt" font-weight="bold" color="#0c1a3d" margin-top="1mm">{{priceStr}}</fo:block>
                                    </fo:table-cell>
                                    <fo:table-cell><fo:block/></fo:table-cell>
                                    <fo:table-cell border="0.7pt solid #cbd5e1" background-color="#f8fafc" padding="3mm">
                                      <fo:block font-size="7pt" font-weight="bold" color="#64748b">WHOLESALE PRICE</fo:block>
                                      <fo:block font-size="14pt" font-weight="bold" color="#0c1a3d" margin-top="1mm">{{wholesaleStr}}</fo:block>
                                    </fo:table-cell>
                                  </fo:table-row>
                                  <fo:table-row height="3mm"><fo:table-cell number-columns-spanned="3"><fo:block/></fo:table-cell></fo:table-row>
                                  <fo:table-row>
                                    <fo:table-cell border="0.7pt solid #bbf7d0" background-color="#f0fdf4" padding="3mm">
                                      <fo:block font-size="7pt" font-weight="bold" color="#166534">MIN ORDER (MOQ)</fo:block>
                                      <fo:block font-size="13pt" font-weight="bold" color="#14532d" margin-top="1mm">{{moq}} units</fo:block>
                                    </fo:table-cell>
                                    <fo:table-cell><fo:block/></fo:table-cell>
                                    <fo:table-cell border="0.7pt solid #bfdbfe" background-color="#eff6ff" padding="3mm">
                                      <fo:block font-size="7pt" font-weight="bold" color="#1e40af">AVAILABLE STOCK</fo:block>
                                      <fo:block font-size="13pt" font-weight="bold" color="#1e3a8a" margin-top="1mm">{{stock}} units</fo:block>
                                    </fo:table-cell>
                                  </fo:table-row>
                                </fo:table-body>
                              </fo:table>
                            </fo:table-cell>
                          </fo:table-row>
                        </fo:table-body>
                      </fo:table>

                      {{descHeading}}
                      {{descBlock}}

                      {{specHeading}}
                      <fo:table table-layout="fixed" width="100%" border="0.6pt solid #cbd5e1" space-after="3.5mm">
                        <fo:table-column column-width="22%"/>
                        <fo:table-column column-width="28%"/>
                        <fo:table-column column-width="22%"/>
                        <fo:table-column column-width="28%"/>
                        <fo:table-body>
                          {{specRows}}
                        </fo:table-body>
                      </fo:table>

                      {{bulletsSection}}
                      {{tagsSection}}

                      <fo:block border="0.6pt solid #e2e8f0" background-color="#f8fafc" padding="3mm 3.5mm" margin-top="2mm">
                        <fo:block font-size="7.8pt" font-weight="bold" color="#0c1a3d">TRADE &amp; AUTHENTICITY NOTE</fo:block>
                        <fo:block font-size="8pt" color="#475569" margin-top="1mm" line-height="1.4">
                          Direct artisan B2B listing on KalaSetu Marketplace. Styling props (if shown in secondary lifestyle photos) are for display only and are not included unless explicitly stated. Verify HSN and GeM codes prior to tax invoicing.
                        </fo:block>
                      </fo:block>

                      <fo:block id="end-of-doc"/>
                    </fo:flow>
                  </fo:page-sequence>
                </fo:root>
                """;

        return template
                .replace("{{fontFamily}}", fontFamily)
                .replace("{{sku}}", xmlEsc(sku))
                .replace("{{statusBg}}", statusBg)
                .replace("{{statusFg}}", statusFg)
                .replace("{{statusLabel}}", statusLabel)
                .replace("{{dateStr}}", xmlEsc(dateStr))
                .replace("{{imageBlock}}", imageBlock)
                .replace("{{category}}", xmlEsc(category))
                .replace("{{titleEn}}", xmlEsc(titleEn))
                .replace("{{altTitleBlock}}", altTitleBlock.toString())
                .replace("{{artisanLine}}", xmlEsc(artisanLine))
                .replace("{{priceStr}}", xmlEsc(priceStr))
                .replace("{{wholesaleStr}}", xmlEsc(wholesaleStr))
                .replace("{{moq}}", String.valueOf(Math.max(1, p.getMoq())))
                .replace("{{stock}}", String.valueOf(Math.max(0, p.getStock())))
                .replace("{{descHeading}}", sectionHeading("Product Description"))
                .replace("{{descBlock}}", descBlock.toString())
                .replace("{{specHeading}}", sectionHeading("Product Specifications"))
                .replace("{{specRows}}", specRows)
                .replace("{{bulletsSection}}", bulletsSection.toString())
                .replace("{{tagsSection}}", tagsSection.toString());
    }

    private String sectionHeading(String title) {
        return "<fo:block font-size=\"10.4pt\" font-weight=\"bold\" color=\"#0c1a3d\" "
                + "border-bottom=\"1.5pt solid #c6f03a\" padding-bottom=\"1mm\" "
                + "margin-top=\"2.5mm\" space-after=\"2mm\" keep-with-next=\"always\">"
                + title + "</fo:block>";
    }

    private String specRow(String l1, String v1, String l2, String v2) {
        return "<fo:table-row border-bottom=\"0.5pt solid #e2e8f0\">"
                + "<fo:table-cell background-color=\"#f1f5f9\" padding=\"1.9mm 2.5mm\" border-right=\"0.5pt solid #e2e8f0\">"
                + "<fo:block font-size=\"7.8pt\" font-weight=\"bold\" color=\"#475569\">" + xmlEsc(l1) + "</fo:block></fo:table-cell>"
                + "<fo:table-cell padding=\"1.9mm 2.5mm\" border-right=\"0.5pt solid #e2e8f0\">"
                + "<fo:block font-size=\"8.6pt\" color=\"#0f172a\">" + xmlEsc(v1) + "</fo:block></fo:table-cell>"
                + "<fo:table-cell background-color=\"#f1f5f9\" padding=\"1.9mm 2.5mm\" border-right=\"0.5pt solid #e2e8f0\">"
                + "<fo:block font-size=\"7.8pt\" font-weight=\"bold\" color=\"#475569\">" + xmlEsc(l2) + "</fo:block></fo:table-cell>"
                + "<fo:table-cell padding=\"1.9mm 2.5mm\">"
                + "<fo:block font-size=\"8.6pt\" color=\"#0f172a\">" + xmlEsc(v2) + "</fo:block></fo:table-cell>"
                + "</fo:table-row>";
    }

    private String formatInr(BigDecimal val) {
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.of("en", "IN"));
        nf.setMaximumFractionDigits(0);
        return "\u20B9" + nf.format(val);
    }

    private String safeText(String s, String fallback) {
        return (s == null || s.isBlank()) ? fallback : s.trim();
    }

    private String sanitizeFilename(String raw) {
        String s = safeText(raw, "product").replaceAll("[^A-Za-z0-9_-]+", "-").replaceAll("-+", "-");
        if (s.startsWith("-")) s = s.substring(1);
        if (s.endsWith("-")) s = s.substring(0, s.length() - 1);
        if (s.isBlank()) return "product";
        return s.length() > 48 ? s.substring(0, 48) : s;
    }

    private String xmlEsc(String input) {
        if (input == null) return "";
        StringBuilder sb = new StringBuilder(input.length());
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            switch (c) {
                case '&' -> sb.append("&amp;");
                case '<' -> sb.append("&lt;");
                case '>' -> sb.append("&gt;");
                case '"' -> sb.append("&quot;");
                case '\'' -> sb.append("&apos;");
                default -> {
                    if (c == '\t' || c == '\n' || c == '\r' || c >= 0x20) {
                        sb.append(c);
                    }
                }
            }
        }
        return sb.toString();
    }
}
