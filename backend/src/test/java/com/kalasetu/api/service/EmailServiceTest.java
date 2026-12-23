package com.kalasetu.api.service;

import com.kalasetu.api.config.AuthProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

    @Mock
    private JavaMailSender mailSender;

    private EmailService emailService;

    @BeforeEach
    void setUp() {
        emailService = new EmailService(mailSender, new AuthProperties());
    }

    @Test
    void buildOtpHtml_preservesLiteralPercentSignsAndInsertsValues() {
        String html = assertDoesNotThrow(() -> emailService.buildOtpHtml("482913", 5));

        assertTrue(html.contains("482913"));
        assertTrue(html.contains("5 minutes"));
        assertTrue(html.contains("width=\"100%\""));
        assertFalse(html.contains("{{otp}}"));
        assertFalse(html.contains("{{expiryMinutes}}"));
    }
}
