package com.kalasetu.api;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.config.AuthProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({AuthProperties.class, AiProperties.class})
public class KalasetuBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(KalasetuBackendApplication.class, args);
    }
}
