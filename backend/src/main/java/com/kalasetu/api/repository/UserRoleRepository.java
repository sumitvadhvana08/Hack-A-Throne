package com.kalasetu.api.repository;

import com.kalasetu.api.entity.UserRoleEntry;
import com.kalasetu.api.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRoleRepository extends JpaRepository<UserRoleEntry, Long> {
    List<UserRoleEntry> findByUserId(Long userId);
    Optional<UserRoleEntry> findByUserIdAndRole(Long userId, UserRole role);
    boolean existsByUserIdAndRole(Long userId, UserRole role);
}
