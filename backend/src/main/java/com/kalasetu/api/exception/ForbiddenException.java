package com.kalasetu.api.exception;

import lombok.Getter;

/**
 * Typed HTTP 403 error carrying a machine-readable code (e.g. ROLE_NOT_ADDED, SELF_DEALING_NOT_ALLOWED).
 */
@Getter
public class ForbiddenException extends RuntimeException {
    private final String code;

    public ForbiddenException(String code, String message) {
        super(message);
        this.code = code;
    }
}
