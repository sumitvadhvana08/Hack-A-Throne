package com.kalasetu.api.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.dto.ErrorResponse;
import com.kalasetu.api.security.JwtAuthenticationFilter;
import com.kalasetu.api.security.OAuth2AuthenticationFailureHandler;
import com.kalasetu.api.security.OAuth2AuthenticationSuccessHandler;
import com.kalasetu.api.security.OAuth2RoleCookieFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.time.Instant;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final OAuth2RoleCookieFilter oAuth2RoleCookieFilter;
    private final OAuth2AuthenticationSuccessHandler oAuth2SuccessHandler;
    private final OAuth2AuthenticationFailureHandler oAuth2FailureHandler;
    private final ObjectMapper objectMapper;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                // IF_REQUIRED allows Spring OAuth2 Client state storage during the Google redirect handshake,
                // while all API requests authenticate via stateless JWT bearer tokens.
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            ErrorResponse body = new ErrorResponse(
                                    Instant.now(),
                                    HttpStatus.UNAUTHORIZED.value(),
                                    HttpStatus.UNAUTHORIZED.getReasonPhrase(),
                                    "Authentication required.",
                                    null,
                                    null
                            );
                            objectMapper.writeValue(response.getOutputStream(), body);
                        })
                )
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ASYNC).permitAll()
                        .requestMatchers(
                                "/api/health",
                                "/api/bootstrap",
                                "/api/newsletter",
                                "/api/events/public",
                                "/api/auth/register",
                                "/api/auth/login",
                                "/api/auth/otp/send",
                                "/api/auth/otp/verify",
                                "/api/auth/otp/resend",
                                "/api/auth/oauth2/exchange",
                                "/api/auth/refresh",
                                "/api/auth/logout",
                                "/oauth2/**",
                                "/login/oauth2/**"
                        ).permitAll()
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/products/**", "/api/artisans/**", "/api/categories", "/uploads/**").permitAll()
                        .requestMatchers("/api/buyer/**").hasRole("BUYER")
                        .requestMatchers("/api/seller/**").hasRole("SELLER")
                        .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/products").hasRole("SELLER")
                        .requestMatchers(org.springframework.http.HttpMethod.PATCH, "/api/products/**").hasRole("SELLER")
                        .requestMatchers(org.springframework.http.HttpMethod.DELETE, "/api/products/**").hasRole("SELLER")
                        .requestMatchers("/api/ai/health").hasAnyRole("SELLER", "ADMIN")
                        .requestMatchers("/api/ai/transcribe", "/api/ai/catalog", "/api/ai/pricing", "/api/ai/analyze-image", "/api/ai/enhance-image").hasAnyRole("SELLER", "ADMIN")
                        .requestMatchers("/api/inquiries/**", "/api/orders/**", "/api/messages/**").hasAnyRole("BUYER", "SELLER", "ADMIN")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/auth/me", "/api/auth/role", "/api/events/stream").authenticated()
                        .anyRequest().authenticated()
                )
                .oauth2Login(oauth2 -> oauth2
                        .successHandler(oAuth2SuccessHandler)
                        .failureHandler(oAuth2FailureHandler)
                )
                .addFilterBefore(oAuth2RoleCookieFilter, OAuth2AuthorizationRequestRedirectFilter.class)
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
