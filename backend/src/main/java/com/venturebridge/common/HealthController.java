package com.venturebridge.common;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class HealthController {

    /**
     * Lightweight liveness endpoint for Render and container health checks.
     */
    @GetMapping({"/health", "/api/v1/health"})
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "venturebridge-backend",
                "timestamp", Instant.now().toString()
        ));
    }
}
