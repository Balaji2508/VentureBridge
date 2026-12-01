package com.venturebridge.modules.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;

public class AuthDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginRequest {
        @NotBlank(message = "Please enter your email address.")
        @Email(message = "Enter a valid email address.")
        private String email;

        @NotBlank(message = "Please enter your password.")
        private String password;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RegisterRequest {
        @NotBlank(message = "Please enter your email address.")
        @Email(message = "Enter a valid email address.")
        private String email;

        @NotBlank(message = "Please enter a password.")
        @Size(min = 8, message = "Password must be at least 8 characters.")
        @Pattern(
            regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$",
            message = "Password must be at least 8 characters and include uppercase, lowercase, and a number."
        )
        private String password;

        @NotBlank(message = "Please enter your first name.")
        @Size(max = 100, message = "First name must not exceed 100 characters.")
        private String firstName;

        @NotBlank(message = "Please enter your last name.")
        @Size(max = 100, message = "Last name must not exceed 100 characters.")
        private String lastName;

        @NotBlank(message = "Please enter your 10-digit Indian mobile number.")
        @Pattern(
            regexp = "^(\\+91|91)?[\\s\\-]?[6-9][0-9]{9}$",
            message = "Mobile number must contain 10 digits (starting with 6-9)."
        )
        private String phone;

        private String state;
        private String city;

        @Pattern(
            regexp = "^$|^[1-9][0-9]{5}$",
            message = "PIN code must be a valid 6-digit Indian postal code."
        )
        private String pincode;

        private String district;
        private String businessAddress;

        @Pattern(
            regexp = "^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$",
            message = "Invalid 15-character GSTIN format (e.g. 29AABCN1234F1Z5)."
        )
        private String gstin;

        @NotBlank(message = "Please select your platform role.")
        private String role; // FOUNDER, INVESTOR, CUSTOMER

        private String companyOrFirmName;
        private String bio;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AuthResponse {
        private String accessToken;
        private String refreshToken;
        @Builder.Default
        private String tokenType = "Bearer";
        private Long expiresIn;
        private UserSummary user;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RefreshTokenRequest {
        @NotBlank(message = "Refresh token is required")
        private String refreshToken;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UserSummary {
        private Long id;
        private String email;
        private String firstName;
        private String lastName;
        private String fullName;
        private String phone;
        private String state;
        private String city;
        private String pincode;
        private String district;
        private String businessAddress;
        private String gstin;
        private String avatarUrl;
        private String primaryRole;
        private Boolean isVerified;
        private Boolean isActive;
        private Set<String> roles;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ForgotPasswordRequest {
        @NotBlank(message = "Please enter your registered email address.")
        @Email(message = "Enter a valid email address.")
        private String email;

        public void setEmail(String email) {
            this.email = email != null ? email.trim() : null;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VerifyResetOtpRequest {
        @NotBlank(message = "Email address is required.")
        @Email(message = "Enter a valid email address.")
        private String email;

        @NotBlank(message = "Please enter the 6-digit verification OTP.")
        @Pattern(regexp = "^[0-9]{6}$", message = "OTP must be a valid 6-digit code.")
        private String otp;

        public void setEmail(String email) {
            this.email = email != null ? email.trim() : null;
        }

        public void setOtp(String otp) {
            this.otp = otp != null ? otp.trim() : null;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerifyResetOtpResponse {
        private String resetToken;
        private String message;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResetPasswordRequest {
        @NotBlank(message = "Email address is required.")
        @Email(message = "Enter a valid email address.")
        private String email;

        @NotBlank(message = "Reset session token is required.")
        private String resetToken;

        @NotBlank(message = "Please enter a new password.")
        @Size(min = 8, message = "Password must be at least 8 characters.")
        @Pattern(
            regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$",
            message = "Password must be at least 8 characters and include uppercase, lowercase, and a number."
        )
        private String newPassword;

        @NotBlank(message = "Please confirm your new password.")
        private String confirmPassword;

        public void setEmail(String email) {
            this.email = email != null ? email.trim() : null;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UpdateProfileNameRequest {
        @NotBlank(message = "First name is required.")
        @Size(min = 1, max = 50, message = "First name must be between 1 and 50 characters.")
        @Pattern(
            regexp = "^[\\p{L}\\p{M}][\\p{L}\\p{M}\\s'.-]{0,49}$",
            message = "First name may only contain letters, spaces, apostrophes, hyphens, or periods."
        )
        private String firstName;

        @NotBlank(message = "Last name is required.")
        @Size(min = 1, max = 50, message = "Last name must be between 1 and 50 characters.")
        @Pattern(
            regexp = "^[\\p{L}\\p{M}][\\p{L}\\p{M}\\s'.-]{0,49}$",
            message = "Last name may only contain letters, spaces, apostrophes, hyphens, or periods."
        )
        private String lastName;

        public void setFirstName(String firstName) {
            this.firstName = firstName != null ? firstName.trim() : null;
        }

        public void setLastName(String lastName) {
            this.lastName = lastName != null ? lastName.trim() : null;
        }
    }
}
