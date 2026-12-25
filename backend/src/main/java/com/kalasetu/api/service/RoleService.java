package com.kalasetu.api.service;

import com.kalasetu.api.entity.User;
import com.kalasetu.api.entity.UserRoleEntry;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.repository.UserRoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/**
 * Manages the user_roles table and creates role-specific profiles (Artisan / BuyerProfile)
 * only when the corresponding role is assigned.
 */
@Service
@RequiredArgsConstructor
public class RoleService {

    private final UserRoleRepository userRoleRepository;
    private final ProfileService profileService;

    @Transactional(readOnly = true)
    public boolean hasRole(User user, UserRole role) {
        if (user == null || role == null) return false;
        if (user.getId() != null && userRoleRepository.existsByUserIdAndRole(user.getId(), role)) {
            return true;
        }
        return user.hasRole(role);
    }

    @Transactional(readOnly = true)
    public Set<UserRole> getRoles(User user) {
        if (user == null) return Collections.emptySet();
        EnumSet<UserRole> roles = EnumSet.noneOf(UserRole.class);
        if (user.getId() != null) {
            List<UserRoleEntry> entries = userRoleRepository.findByUserId(user.getId());
            for (UserRoleEntry entry : entries) {
                roles.add(entry.getRole());
            }
        }
        if (roles.isEmpty()) {
            roles.addAll(user.getRoles());
        }
        return Collections.unmodifiableSet(roles);
    }

    /**
     * Idempotently assigns SELLER or BUYER to a user and ensures the matching profile exists.
     * ADMIN can never be added through this helper.
     */
    @Transactional
    public UserRoleEntry addRole(User user, UserRole role) {
        if (role == null || role == UserRole.ADMIN) {
            throw new BadRequestException("Only SELLER or BUYER roles can be added.");
        }
        UserRoleEntry entry = userRoleRepository.findByUserIdAndRole(user.getId(), role)
                .orElseGet(() -> {
                    try {
                        UserRoleEntry saved = userRoleRepository.saveAndFlush(UserRoleEntry.builder()
                                .user(user)
                                .role(role)
                                .build());
                        user.getRoleEntries().add(saved);
                        return saved;
                    } catch (DataIntegrityViolationException ex) {
                        return userRoleRepository.findByUserIdAndRole(user.getId(), role)
                                .orElseThrow(() -> ex);
                    }
                });

        ensureProfileForRole(user, role);
        return entry;
    }

    /**
     * Internal migration helper allowing legacy ADMIN rows in users.role to be mirrored into user_roles.
     */
    @Transactional
    public void migrateLegacyRole(User user) {
        UserRole legacy = user.getRole();
        if (legacy == null) return;
        if (!userRoleRepository.existsByUserIdAndRole(user.getId(), legacy)) {
            UserRoleEntry saved = userRoleRepository.save(UserRoleEntry.builder()
                    .user(user)
                    .role(legacy)
                    .build());
            user.getRoleEntries().add(saved);
        }
    }

    @Transactional
    public void ensureProfileForRole(User user, UserRole role) {
        if (role == UserRole.SELLER) {
            profileService.ensureArtisanProfile(user);
        } else if (role == UserRole.BUYER) {
            profileService.ensureBuyerProfile(user);
        }
    }
}
