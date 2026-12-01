package com.venturebridge.modules.auth;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Authentication and User Registration Endpoints")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;

    @PostMapping("/register")
    @Operation(summary = "Register as Founder, Investor, or Customer")
    public ResponseEntity<ApiResponse<AuthDto.AuthResponse>> register(@Valid @RequestBody AuthDto.RegisterRequest request) {
        AuthDto.AuthResponse response = authService.register(request);
        return ResponseEntity.ok(ApiResponse.ok("Registration successful", response));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user and get JWT tokens")
    public ResponseEntity<ApiResponse<AuthDto.AuthResponse>> login(@Valid @RequestBody AuthDto.LoginRequest request) {
        AuthDto.AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Login successful", response));
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user profile")
    public ResponseEntity<ApiResponse<AuthDto.UserSummary>> getCurrentUser(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Not authenticated"));
        }
        AuthDto.UserSummary user = authService.getCurrentUser(principal);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update authenticated user's first and last name")
    public ResponseEntity<ApiResponse<AuthDto.UserSummary>> updateProfileName(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AuthDto.UpdateProfileNameRequest request) {
        if (principal == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Not authenticated"));
        }
        AuthDto.UserSummary updated = authService.updateProfileName(principal, request);
        return ResponseEntity.ok(ApiResponse.ok("Name updated successfully", updated));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a 6-digit password reset OTP for a Founder account")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody AuthDto.ForgotPasswordRequest request) {
        String message = passwordResetService.requestFounderResetOtp(request);
        return ResponseEntity.ok(ApiResponse.ok(message, null));
    }

    @PostMapping("/verify-reset-otp")
    @Operation(summary = "Verify Founder password reset OTP and obtain single-use reset token")
    public ResponseEntity<ApiResponse<AuthDto.VerifyResetOtpResponse>> verifyResetOtp(
            @Valid @RequestBody AuthDto.VerifyResetOtpRequest request) {
        AuthDto.VerifyResetOtpResponse response = passwordResetService.verifyFounderResetOtp(request);
        return ResponseEntity.ok(ApiResponse.ok(response.getMessage(), response));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset Founder password using verified reset token")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody AuthDto.ResetPasswordRequest request) {
        passwordResetService.resetFounderPassword(request);
        return ResponseEntity.ok(ApiResponse.ok("Password reset successfully. Please sign in with your new password.", null));
    }

    @PostMapping("/logout")
    @Operation(summary = "Logout user")
    public ResponseEntity<ApiResponse<Void>> logout() {
        return ResponseEntity.ok(ApiResponse.ok("Logged out successfully", null));
    }
}
