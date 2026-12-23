package com.kalasetu.api.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class AuthProperties {

    private String frontendUrl = "http://localhost:3000";
    private Mail mail = new Mail();
    private Jwt jwt = new Jwt();
    private Cors cors = new Cors();
    private Otp otp = new Otp();

    @Getter
    @Setter
    public static class Mail {
        private String from = "no-reply@kalasetu.in";
    }

    @Getter
    @Setter
    public static class Jwt {
        private String secret;
        private long expirationMs = 86_400_000L;
    }

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:3000", "http://localhost:5173");
    }

    @Getter
    @Setter
    public static class Otp {
        private int expirationMinutes = 5;
        private int resendCooldownSeconds = 60;
        private int maxAttempts = 5;
        private int rateLimitMaxRequests = 5;
        private int rateLimitWindowMinutes = 15;
    }
}
