package com.kalasetu.api.config;

import com.kalasetu.api.entity.User;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.service.RoleService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Idempotently copies existing users.role values into user_roles on startup.
 * Keeps users.role intact as a deprecated primary role for backward compatibility.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UserRoleMigrationRunner implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleService roleService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int migrated = 0;
        for (User user : userRepository.findAll()) {
            if (user.getRole() != null) {
                roleService.migrateLegacyRole(user);
                migrated++;
            }
        }
        log.info("User role migration check complete (processed {} user(s) with legacy primary role).", migrated);
    }
}
