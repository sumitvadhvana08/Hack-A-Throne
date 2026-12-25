package com.kalasetu.api.service;

import com.kalasetu.api.config.AuthProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

/**
 * Sends branded HTML emails using Spring Boot Mail with a configurable display sender name
 * (kalasetu.mail.from-name, default "KalaSetu"). All outgoing email types go through
 * sendHtmlEmail(...) so the From header is applied uniformly.
 * Never logs OTP values or SMTP credentials.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;
    private final AuthProperties authProperties;

    @Value("${spring.mail.host:smtp.gmail.com}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${kalasetu.mail.from-name:KalaSetu}")
    private String mailFromName;

    public void sendOtpEmail(String toEmail, String otp) {
        sendOtpEmail(toEmail, otp, authProperties.getOtp().getExpirationMinutes());
    }

    public void sendOtpEmail(String toEmail, String otp, int expiryMinutes) {
        int effectiveExpiry = expiryMinutes > 0
                ? expiryMinutes
                : authProperties.getOtp().getExpirationMinutes();
        sendHtmlEmail(
                toEmail,
                "Your KalaSetu Verification Code",
                buildOtpHtml(otp, effectiveExpiry),
                "OTP verification"
        );
    }

    /**
     * Shared sender for every email type (OTP, and any future welcome, order, or inquiry
     * notification emails) so the UTF-8 display name and From address stay consistent.
     */
    protected void sendHtmlEmail(String toEmail, String subject, String htmlBody, String logLabel) {
        try {
            if (mailUsername == null || mailUsername.isBlank()) {
                throw new IllegalStateException("SMTP username (MAIL_USERNAME) is not configured.");
            }
            String fromAddress = resolveFromAddress();
            String fromName = resolveFromName();

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(new InternetAddress(fromAddress, fromName, StandardCharsets.UTF_8.name()));
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);

            mailSender.send(message);
            log.info("{} email dispatched to {}", logLabel, maskEmail(toEmail));
        } catch (MessagingException | MailException | UnsupportedEncodingException ex) {
            log.error("Failed to send {} email to {}: {} ({})", logLabel, maskEmail(toEmail), ex.getMessage(), ex.getClass().getSimpleName());
            throw new IllegalStateException("Unable to send email right now. Please try again later.");
        }
    }

    /**
     * Uses MAIL_USERNAME as the From address (Gmail SMTP rewrites mismatched From addresses).
     * Falls back to app.mail.from only if MAIL_USERNAME is absent.
     */
    String resolveFromAddress() {
        if (mailUsername != null && !mailUsername.isBlank()) {
            return mailUsername.trim();
        }
        String configured = authProperties.getMail().getFrom();
        return configured != null ? configured.trim() : "";
    }

    String resolveFromName() {
        return (mailFromName != null && !mailFromName.isBlank())
                ? mailFromName.trim()
                : "KalaSetu";
    }

    String buildOtpHtml(String otp, int expiryMinutes) {
        int effectiveExpiry = expiryMinutes > 0
                ? expiryMinutes
                : authProperties.getOtp().getExpirationMinutes();
        String expiryText = effectiveExpiry == 1
                ? "1 minute"
                : effectiveExpiry + " minutes";

        String template = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>KalaSetu Verification Code</title>
                </head>
                <body style="margin:0;padding:0;background-color:#e2edfb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0c1a3d;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #e3e9f3;">
                          <tr>
                            <td style="padding:28px 32px 20px;background-color:#0c1a3d;color:#ffffff;">
                              <div style="font-size:20px;font-weight:700;letter-spacing:-0.02em;">KalaSetu</div>
                              <div style="font-size:12px;color:#c6f03a;margin-top:4px;font-weight:600;">Artisan Market Linkage &amp; Smart Cataloging</div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:32px;">
                              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#0c1a3d;">Verify your email address</h1>
                              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#56617e;">
                                Use the 6-digit verification code below to sign in to your KalaSetu account. This code is single-use and expires in <strong>{{expiryText}}</strong>.
                              </p>
                              <div style="background-color:#f2f7fd;border:1px solid #dbe3ef;border-radius:16px;padding:20px;text-align:center;margin-bottom:24px;">
                                <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#0c1a3d;">{{otp}}</span>
                              </div>
                              <div style="background-color:#fff4ed;border-left:4px solid #ff7a2f;border-radius:8px;padding:12px 16px;font-size:12px;line-height:1.5;color:#24386e;">
                                <strong>Security Notice:</strong> Never share this code with anyone. KalaSetu will never ask you for your OTP over phone, WhatsApp, or email. If you did not request this code, you can safely ignore this message.
                              </div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:20px 32px;background-color:#f2f7fd;border-top:1px solid #e3e9f3;font-size:12px;color:#56617e;text-align:center;">
                              &copy; 2026 KalaSetu &middot; Empowering Indian Artisan Clusters
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """;
        return template
                .replace("{{expiryText}}", expiryText)
                .replace("{{otp}}", otp);
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(at);
    }
}
