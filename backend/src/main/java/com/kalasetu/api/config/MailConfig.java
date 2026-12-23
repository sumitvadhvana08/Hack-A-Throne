package com.kalasetu.api.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.util.Properties;

/**
 * Configures JavaMailSender from environment-backed Spring properties.
 * Strips whitespace from Gmail App Passwords (Google displays them in 4-char groups).
 * Never hardcodes or logs SMTP credentials.
 */
@Configuration
public class MailConfig {

    @Bean
    @Primary
    public JavaMailSender javaMailSender(
            @Value("${spring.mail.host:smtp.gmail.com}") String host,
            @Value("${spring.mail.port:587}") int port,
            @Value("${spring.mail.username:}") String username,
            @Value("${spring.mail.password:}") String password
    ) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        String cleanHost = host != null ? host.trim() : "smtp.gmail.com";
        String cleanUser = username != null ? username.trim() : "";
        String cleanPass = password != null ? password.trim() : "";
        if (cleanHost.equalsIgnoreCase("smtp.gmail.com")) {
            cleanPass = cleanPass.replaceAll("\\s+", "");
        }

        sender.setHost(cleanHost);
        sender.setPort(port);
        sender.setUsername(cleanUser);
        sender.setPassword(cleanPass);

        Properties props = sender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.starttls.required", "true");
        props.put("mail.smtp.connectiontimeout", "10000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");
        return sender;
    }
}
