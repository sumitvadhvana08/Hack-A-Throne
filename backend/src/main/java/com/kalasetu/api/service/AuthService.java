package com.kalasetu.api.service;

import com.kalasetu.api.dto.AuthResponse;
import com.kalasetu.api.dto.UserResponse;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.OAuth2AuthorizationCodeStore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final OAuth2AuthorizationCodeStore codeStore;
    private final ProfileService profileService;

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        return UserResponse.fromEntity(user);
    }

    @Transactional
    public AuthResponse selectRole(Long userId, UserRole requestedRole) {
        if (requestedRole == null || requestedRole == UserRole.ADMIN) {
            throw new BadRequestException("Only SELLER or BUYER roles can be selected.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));

        if (user.getRole() == UserRole.ADMIN) {
            throw new BadRequestException("ADMIN role cannot be modified through this endpoint.");
        }

        user.setRole(requestedRole);
        User saved = userRepository.save(user);
        if (requestedRole == UserRole.SELLER) {
            profileService.ensureArtisanProfile(saved);
        } else if (requestedRole == UserRole.BUYER) {
            profileService.ensureBuyerProfile(saved);
        }
        String newToken = jwtService.generateAccessToken(saved);
        return AuthResponse.of(newToken, jwtService.getExpirationMs(), UserResponse.fromEntity(saved));
    }

    @Transactional(readOnly = true)
    public AuthResponse exchangeOAuthCode(String code) {
        Long userId = codeStore.consumeCode(code)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired Google sign-in code."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));

        if (!user.isEnabled()) {
            throw new UnauthorizedException("This account has been disabled.");
        }

        String token = jwtService.generateAccessToken(user);
        return AuthResponse.of(token, jwtService.getExpirationMs(), UserResponse.fromEntity(user));
    }
}
