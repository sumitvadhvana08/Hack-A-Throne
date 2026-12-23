package com.kalasetu.api.service;

import com.kalasetu.api.config.AuthProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

/**
 * Sends branded HTML OTP emails using Spring Boot Mail.
 * Never logs the OTP value or SMTP credentials.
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

    public void sendOtpEmail(String toEmail, String otp, int expiryMinutes) {
        try {
            if (mailUsername == null || mailUsername.isBlank()) {
                throw new IllegalStateException("SMTP username (MAIL_USERNAME) is not configured.");
            }
            String effectiveFrom = resolveFromAddress();

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(effectiveFrom);
            helper.setTo(toEmail);
            helper.setSubject("Your KalaSetu Verification Code");
            helper.setText(buildOtpHtml(otp, expiryMinutes), true);

            mailSender.send(message);
            log.info("OTP verification email dispatched to {}", maskEmail(toEmail));
        } catch (MessagingException | MailException ex) {
            log.error("Failed to send OTP email to {}: {} ({})", maskEmail(toEmail), ex.getMessage(), ex.getClass().getSimpleName());
            throw new IllegalStateException("Unable to send verification email right now. Please try again later.");
        }
    }

    /**
     * Gmail SMTP requires the From address to match the authenticated account
     * unless a verified Send-As alias is configured.
     */
    private String resolveFromAddress() {
        String configured = authProperties.getMail().getFrom();
        if (mailHost != null && mailHost.equalsIgnoreCase("smtp.gmail.com")
                && mailUsername != null && !mailUsername.isBlank()) {
            if (configured == null || configured.isBlank() || configured.equalsIgnoreCase("no-reply@kalasetu.in")) {
                return mailUsername.trim();
            }
        }
        return (configured != null && !configured.isBlank()) ? configured.trim() : mailUsername.trim();
    }

    String buildOtpHtml(String otp, int expiryMinutes) {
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
                                Use the 6-digit verification code below to sign in to your KalaSetu account. This code is single-use and expires in <strong>{{expiryMinutes}} minutes</strong>.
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
                .replace("{{expiryMinutes}}", String.valueOf(expiryMinutes))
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
