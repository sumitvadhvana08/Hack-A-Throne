package com.kalasetu.api;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.config.AuthProperties;
import com.kalasetu.api.config.CloudflareProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableConfigurationProperties({AuthProperties.class, AiProperties.class, CloudflareProperties.class})
public class KalasetuBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(KalasetuBackendApplication.class, args);
    }
}
