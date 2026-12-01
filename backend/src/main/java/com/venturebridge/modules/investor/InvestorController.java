package com.venturebridge.modules.investor;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/investor")
@RequiredArgsConstructor
@Tag(name = "Investor Portal", description = "Investor Profile & Preferences")
public class InvestorController {

    private final InvestorProfileRepository investorProfileRepository;

    @GetMapping("/profile")
    @Operation(summary = "Get current investor profile")
    public ResponseEntity<ApiResponse<InvestorProfile>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        InvestorProfile profile = investorProfileRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("InvestorProfile", "userId", principal.getId()));
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update current investor profile and investment thesis")
    public ResponseEntity<ApiResponse<InvestorProfile>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProfileUpdateRequest request) {
        InvestorProfile profile = investorProfileRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("InvestorProfile", "userId", principal.getId()));

        if (request.getFirmName() != null) profile.setFirmName(request.getFirmName());
        if (request.getFirmWebsite() != null) profile.setFirmWebsite(request.getFirmWebsite());
        if (request.getState() != null) profile.setState(request.getState());
        if (request.getCity() != null) profile.setCity(request.getCity());
        if (request.getPincode() != null) profile.setPincode(request.getPincode());
        if (request.getGstin() != null) profile.setGstin(request.getGstin());
        if (request.getInvestmentRangeMin() != null) profile.setInvestmentRangeMin(request.getInvestmentRangeMin());
        if (request.getInvestmentRangeMax() != null) profile.setInvestmentRangeMax(request.getInvestmentRangeMax());
        if (request.getPreferredStages() != null) profile.setPreferredStages(request.getPreferredStages());
        if (request.getTargetIndustries() != null) profile.setTargetIndustries(request.getTargetIndustries());
        if (request.getAum() != null) profile.setAum(request.getAum());
        if (request.getBio() != null) profile.setBio(request.getBio());

        profile = investorProfileRepository.save(profile);
        return ResponseEntity.ok(ApiResponse.ok("Investor profile updated", profile));
    }

    @Data
    public static class ProfileUpdateRequest {
        private String firmName;
        private String firmWebsite;
        private String state;
        private String city;
        @Pattern(regexp = "^$|^[1-9][0-9]{5}$", message = "PIN code must be a valid 6-digit Indian postal code.")
        private String pincode;

        @Pattern(regexp = "^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", message = "Enter a valid 15-character GSTIN (e.g. 29AABCN1234F1Z5).")
        private String gstin;

        @DecimalMin(value = "0.0", inclusive = true, message = "Minimum check size must be 0 or greater.")
        private BigDecimal investmentRangeMin;

        @DecimalMin(value = "0.0", inclusive = true, message = "Maximum check size must be 0 or greater.")
        private BigDecimal investmentRangeMax;

        private String preferredStages;
        private String targetIndustries;

        @DecimalMin(value = "0.0", inclusive = true, message = "AUM must be 0 or greater.")
        private BigDecimal aum;
        private String bio;
    }
}
