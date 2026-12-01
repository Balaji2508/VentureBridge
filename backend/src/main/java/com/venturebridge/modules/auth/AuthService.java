package com.venturebridge.modules.auth;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.customer.CustomerProfile;
import com.venturebridge.modules.customer.CustomerProfileRepository;
import com.venturebridge.modules.founder.FounderProfile;
import com.venturebridge.modules.founder.FounderProfileRepository;
import com.venturebridge.modules.investor.InvestorProfile;
import com.venturebridge.modules.investor.InvestorProfileRepository;
import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.subscription.SubscriptionPlan;
import com.venturebridge.modules.subscription.SubscriptionPlanRepository;
import com.venturebridge.modules.subscription.SubscriptionRepository;
import com.venturebridge.modules.user.*;
import com.venturebridge.security.JwtTokenProvider;
import com.venturebridge.security.UserPrincipal;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final FounderProfileRepository founderProfileRepository;
    private final InvestorProfileRepository investorProfileRepository;
    private final CustomerProfileRepository customerProfileRepository;
    private final SubscriptionPlanRepository subscriptionPlanRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final EntityManager entityManager;
    private final com.venturebridge.security.UserDetailsServiceImpl userDetailsService;

    @Transactional
    public AuthDto.AuthResponse register(AuthDto.RegisterRequest request) {
        String normalizedEmail = request.getEmail().toLowerCase().trim();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("An account with this email address already exists.");
        }

        String requestedRole = request.getRole().toUpperCase().trim().replace("ROLE_", "");
        RoleName roleName;
        String primaryRole;

        if ("FOUNDER".equals(requestedRole)) {
            roleName = RoleName.ROLE_FOUNDER;
            primaryRole = "ROLE_FOUNDER";
        } else if ("INVESTOR".equals(requestedRole)) {
            roleName = RoleName.ROLE_INVESTOR;
            primaryRole = "ROLE_INVESTOR";
        } else if ("CUSTOMER".equals(requestedRole)) {
            roleName = RoleName.ROLE_CUSTOMER;
            primaryRole = "ROLE_CUSTOMER";
        } else {
            throw new BadRequestException("Public registration is only available for FOUNDER, INVESTOR, or CUSTOMER roles.");
        }

        Role role = roleRepository.findByName(roleName)
                .orElseGet(() -> roleRepository.save(Role.builder().name(roleName).build()));

        String normalizedPhone = normalizeIndianPhone(request.getPhone());

        User user = User.builder()
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .phone(normalizedPhone)
                .state(trimToNull(request.getState()))
                .city(trimToNull(request.getCity()))
                .pincode(trimToNull(request.getPincode()))
                .district(trimToNull(request.getDistrict()))
                .businessAddress(trimToNull(request.getBusinessAddress()))
                .gstin(trimToNull(request.getGstin()) != null ? request.getGstin().trim().toUpperCase() : null)
                .primaryRole(primaryRole)
                .isVerified(false)
                .isActive(true)
                .roles(new HashSet<>(Collections.singletonList(role)))
                .build();

        final User savedUser = userRepository.save(user);

        // Initialize role-specific profile
        if (roleName == RoleName.ROLE_FOUNDER) {
            String bio = trimToNull(request.getBio()) != null
                    ? request.getBio().trim()
                    : "Founder of " + (trimToNull(request.getCompanyOrFirmName()) != null ? request.getCompanyOrFirmName().trim() : "Ventures");
            FounderProfile founder = FounderProfile.builder()
                    .user(savedUser)
                    .bio(bio)
                    .state(savedUser.getState())
                    .city(savedUser.getCity())
                    .pincode(savedUser.getPincode())
                    .gstin(savedUser.getGstin())
                    .build();
            founderProfileRepository.save(founder);

        } else if (roleName == RoleName.ROLE_INVESTOR) {
            InvestorProfile investor = InvestorProfile.builder()
                    .user(savedUser)
                    .firmName(trimToNull(request.getCompanyOrFirmName()) != null ? request.getCompanyOrFirmName().trim() : null)
                    .state(savedUser.getState())
                    .city(savedUser.getCity())
                    .pincode(savedUser.getPincode())
                    .gstin(savedUser.getGstin())
                    .bio(trimToNull(request.getBio()))
                    .build();
            investorProfileRepository.save(investor);

        } else if (roleName == RoleName.ROLE_CUSTOMER) {
            CustomerProfile customer = CustomerProfile.builder()
                    .user(savedUser)
                    .companyName(trimToNull(request.getCompanyOrFirmName()) != null ? request.getCompanyOrFirmName().trim() : "Enterprise Partner")
                    .jobTitle("Procurement & Innovation Director")
                    .industry("Enterprise Software")
                    .state(savedUser.getState())
                    .city(savedUser.getCity())
                    .pincode(savedUser.getPincode())
                    .gstin(savedUser.getGstin())
                    .bio(trimToNull(request.getBio()) != null ? request.getBio().trim() : "Enterprise partner discovering cutting-edge startup products.")
                    .build();
            customerProfileRepository.save(customer);
        }

        // Generate tokens
        String accessToken = tokenProvider.generateTokenFromUsername(savedUser.getEmail(), savedUser.getId(), savedUser.getPrimaryRole());
        String refreshTokenStr = tokenProvider.generateRefreshToken(savedUser.getEmail());

        RefreshToken refreshToken = RefreshToken.builder()
                .user(savedUser)
                .token(refreshTokenStr)
                .expiryDate(LocalDateTime.now().plusDays(7))
                .build();
        refreshTokenRepository.save(refreshToken);

        return AuthDto.AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshTokenStr)
                .expiresIn(86400000L)
                .user(buildUserSummary(savedUser))
                .build();
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }

    private String normalizeIndianPhone(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        return "+91 " + digits;
    }

    @Transactional
    public AuthDto.AuthResponse login(AuthDto.LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail().toLowerCase().trim(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userPrincipal.getId()));

        String accessToken = tokenProvider.generateToken(authentication);
        String refreshTokenStr = tokenProvider.generateRefreshToken(user.getEmail());

        // In-place update or insert for RefreshToken (fast, prevents duplicate key exceptions on Postgres)
        RefreshToken refreshToken = refreshTokenRepository.findFirstByUserIdOrderByIdDesc(user.getId())
                .orElseGet(() -> RefreshToken.builder().user(user).build());
        refreshToken.setToken(refreshTokenStr);
        refreshToken.setExpiryDate(LocalDateTime.now().plusDays(7));
        refreshTokenRepository.save(refreshToken);
        userDetailsService.evictUser(user.getEmail());

        return AuthDto.AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshTokenStr)
                .expiresIn(86400000L)
                .user(buildUserSummary(user))
                .build();
    }

    public AuthDto.UserSummary getCurrentUser(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", principal.getId()));
        return buildUserSummary(user);
    }

    @Transactional
    public AuthDto.UserSummary updateProfileName(UserPrincipal principal, AuthDto.UpdateProfileNameRequest request) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", principal.getId()));

        String first = request.getFirstName().trim().replaceAll("\\s+", " ");
        String last = request.getLastName().trim().replaceAll("\\s+", " ");
        user.setFirstName(first);
        user.setLastName(last);
        User saved = userRepository.save(user);
        userDetailsService.evictUser(saved.getEmail());
        return buildUserSummary(saved);
    }

    public AuthDto.UserSummary buildUserSummary(User user) {
        Set<String> roleNames = user.getRoles().stream()
                .map(r -> r.getName().name())
                .collect(Collectors.toSet());

        return AuthDto.UserSummary.builder()
                .id(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .state(user.getState())
                .city(user.getCity())
                .pincode(user.getPincode())
                .district(user.getDistrict())
                .businessAddress(user.getBusinessAddress())
                .gstin(user.getGstin())
                .avatarUrl(user.getAvatarUrl())
                .primaryRole(user.getPrimaryRole())
                .isVerified(user.getIsVerified())
                .isActive(user.getIsActive())
                .roles(roleNames)
                .build();
    }
}
