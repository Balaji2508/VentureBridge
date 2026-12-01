package com.venturebridge.security;

import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    // High-performance thread-safe in-memory cache to eliminate redundant WAN roundtrips on every HTTP request
    private final Map<String, CachedPrincipal> principalCache = new ConcurrentHashMap<>();
    private static final long CACHE_TTL_MS = 180_000L; // 3 minutes

    private record CachedPrincipal(UserPrincipal principal, long timestamp) {}

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        if (email == null) {
            throw new UsernameNotFoundException("Email cannot be null");
        }
        String normalizedEmail = email.toLowerCase().trim();

        long now = System.currentTimeMillis();
        CachedPrincipal cached = principalCache.get(normalizedEmail);
        if (cached != null && (now - cached.timestamp()) < CACHE_TTL_MS) {
            return cached.principal();
        }

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        UserPrincipal principal = UserPrincipal.create(user);
        principalCache.put(normalizedEmail, new CachedPrincipal(principal, now));
        return principal;
    }

    @Transactional(readOnly = true)
    public UserDetails loadUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with id: " + id));
        return UserPrincipal.create(user);
    }

    public void evictUser(String email) {
        if (email != null) {
            principalCache.remove(email.toLowerCase().trim());
        }
    }
}
