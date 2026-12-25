package com.kalasetu.api.service;

import com.kalasetu.api.config.AuthProperties;
import jakarta.mail.Address;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

    @Mock
    private JavaMailSender mailSender;

    private AuthProperties authProperties;
    private EmailService emailService;

    @BeforeEach
    void setUp() {
        authProperties = new AuthProperties();
        authProperties.getOtp().setExpirationMinutes(7);
        emailService = new EmailService(mailSender, authProperties);
        ReflectionTestUtils.setField(emailService, "mailHost", "smtp.gmail.com");
        ReflectionTestUtils.setField(emailService, "mailUsername", "sender@example.com");
        ReflectionTestUtils.setField(emailService, "mailFromName", "KalaSetu");
    }

    @Test
    void buildOtpHtml_preservesLiteralPercentSignsAndInsertsValues() {
        String html = assertDoesNotThrow(() -> emailService.buildOtpHtml("482913", 5));

        assertTrue(html.contains("482913"));
        assertTrue(html.contains("5 minutes"));
        assertTrue(html.contains("width=\"100%\""));
        assertFalse(html.contains("{{otp}}"));
        assertFalse(html.contains("{{expiryText}}"));
    }

    @Test
    void sendOtpEmail_setsKalaSetuPersonalFromNameAndUsesConfiguredExpiry() throws Exception {
        MimeMessage mime = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mime);

        emailService.sendOtpEmail("user@example.com", "654321");

        verify(mailSender).send(mime);
        Address[] from = mime.getFrom();
        assertEquals(1, from.length);
        InternetAddress addr = assertInstanceOf(InternetAddress.class, from[0]);
        assertEquals("sender@example.com", addr.getAddress());
        assertEquals("KalaSetu", addr.getPersonal());
        String content = String.valueOf(mime.getContent());
        assertTrue(content.contains("7 minutes"));
        assertTrue(content.contains("654321"));
    }

    @Test
    void sendHtmlEmail_honorsCustomFromNameConfiguration() throws Exception {
        ReflectionTestUtils.setField(emailService, "mailFromName", "KalaSetu Artisan Studio");
        MimeMessage mime = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mime);

        emailService.sendHtmlEmail("user@example.com", "Order Update", "<p>Confirmed</p>", "order notification");

        InternetAddress addr = assertInstanceOf(InternetAddress.class, mime.getFrom()[0]);
        assertEquals("KalaSetu Artisan Studio", addr.getPersonal());
        assertEquals("sender@example.com", addr.getAddress());
    }
}
