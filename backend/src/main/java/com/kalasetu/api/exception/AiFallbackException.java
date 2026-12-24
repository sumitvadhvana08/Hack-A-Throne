package com.kalasetu.api.exception;

import lombok.Getter;

/**
 * Raised when a live AI provider call fails (missing key, timeout, quota, malformed output)
 * and a caller must fall back to deterministic behavior without returning a 500 stack trace.
 */
@Getter
public class AiFallbackException extends RuntimeException {

    private final String code;

    public AiFallbackException(String code, String message) {
        super(message);
        this.code = code;
    }

    public AiFallbackException(String code, String message, Throwable cause) {
        super(message, cause);
        this.code = code;
    }
}
