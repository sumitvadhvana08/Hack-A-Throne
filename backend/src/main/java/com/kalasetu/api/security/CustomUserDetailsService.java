package com.kalasetu.api.security;

import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        return new UserPrincipal(user);
    }

    public UserDetails loadUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + id));
        return new UserPrincipal(user);
    }

    /**
     * Loads the user bound strictly to the active role from the JWT claim,
     * rejecting if the user does not actually hold that role in user_roles.
     */
    public UserDetails loadUserByIdAndActiveRole(Long id, UserRole activeRole) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + id));
        if (activeRole == null || !user.hasRole(activeRole)) {
            throw new UsernameNotFoundException("User does not hold active role: " + activeRole);
        }
        return new UserPrincipal(user, activeRole);
    }
}
