package com.venturebridge.security;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.venturebridge.modules.user.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

@Getter
@AllArgsConstructor
@Builder
public class UserPrincipal implements UserDetails {

    private Long id;
    private String email;
    @JsonIgnore
    private String password;
    private String firstName;
    private String lastName;
    private String primaryRole;
    private Boolean isVerified;
    private Boolean isActive;
    private Collection<? extends GrantedAuthority> authorities;

    public static UserPrincipal create(User user) {
        List<GrantedAuthority> authorities = new java.util.ArrayList<>();
        if (user.getRoles() != null) {
            user.getRoles().forEach(role -> {
                if (role != null && role.getName() != null) {
                    authorities.add(new SimpleGrantedAuthority(role.getName().name()));
                }
            });
        }
        if (user.getPrimaryRole() != null && !user.getPrimaryRole().isBlank()) {
            if (authorities.stream().noneMatch(a -> a.getAuthority().equalsIgnoreCase(user.getPrimaryRole()))) {
                authorities.add(new SimpleGrantedAuthority(user.getPrimaryRole()));
            }
        }

        return UserPrincipal.builder()
                .id(user.getId())
                .email(user.getEmail())
                .password(user.getPassword())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .primaryRole(user.getPrimaryRole())
                .isVerified(user.getIsVerified())
                .isActive(user.getIsActive())
                .authorities(authorities)
                .build();
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return Boolean.TRUE.equals(isActive);
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return Boolean.TRUE.equals(isActive);
    }
}
