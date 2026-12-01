package com.venturebridge.modules.founder;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.common.PagedResponse;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.investor.InvestorProfile;
import com.venturebridge.modules.investor.InvestorProfileRepository;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/founder")
@RequiredArgsConstructor
@Tag(name = "Founder Portal", description = "Founder Profile & Investor Discovery")
public class FounderController {

    private final FounderProfileRepository founderProfileRepository;
    private final InvestorProfileRepository investorProfileRepository;

    @GetMapping("/profile")
    @Operation(summary = "Get current founder profile")
    public ResponseEntity<ApiResponse<FounderProfile>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        FounderProfile profile = founderProfileRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("FounderProfile", "userId", principal.getId()));
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update current founder profile")
    public ResponseEntity<ApiResponse<FounderProfile>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProfileUpdateRequest request) {
        FounderProfile profile = founderProfileRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("FounderProfile", "userId", principal.getId()));

        if (request.getBio() != null) profile.setBio(request.getBio());
        if (request.getLinkedinUrl() != null) profile.setLinkedinUrl(request.getLinkedinUrl());
        if (request.getLocation() != null) profile.setLocation(request.getLocation());
        if (request.getState() != null) profile.setState(request.getState());
        if (request.getCity() != null) profile.setCity(request.getCity());
        if (request.getPincode() != null) profile.setPincode(request.getPincode());
        if (request.getGstin() != null) profile.setGstin(request.getGstin());
        if (request.getTotalFundingRaised() != null) profile.setTotalFundingRaised(request.getTotalFundingRaised());
        if (request.getExperienceYears() != null) profile.setExperienceYears(request.getExperienceYears());

        profile = founderProfileRepository.save(profile);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated", profile));
    }

    @GetMapping("/investors")
    @Operation(summary = "Discover investors by target industry, city, or firm name")
    public ResponseEntity<ApiResponse<PagedResponse<InvestorProfile>>> discoverInvestors(
            @RequestParam(required = false) String industry,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<InvestorProfile> pageResult;

        if (industry != null && !industry.isBlank() && !industry.equalsIgnoreCase("All")) {
            pageResult = investorProfileRepository.findByTargetIndustriesContainingIgnoreCase(industry, pageable);
        } else if (city != null && !city.isBlank() && !city.equalsIgnoreCase("All")) {
            pageResult = investorProfileRepository.findByCityIgnoreCase(city, pageable);
        } else if (search != null && !search.isBlank()) {
            pageResult = investorProfileRepository.findByFirmNameContainingIgnoreCase(search, pageable);
        } else {
            pageResult = investorProfileRepository.findAll(pageable);
        }

        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(pageResult)));
    }

    @GetMapping("/investors/{id}")
    @Operation(summary = "Get investor profile details")
    public ResponseEntity<ApiResponse<InvestorProfile>> getInvestorById(@PathVariable Long id) {
        InvestorProfile profile = investorProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("InvestorProfile", "id", id));
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }

    @Data
    public static class ProfileUpdateRequest {
        private String bio;
        private String linkedinUrl;
        private String location;
        private String state;
        private String city;
        @Pattern(regexp = "^$|^[1-9][0-9]{5}$", message = "PIN code must be a valid 6-digit Indian postal code.")
        private String pincode;

        @Pattern(regexp = "^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", message = "Enter a valid 15-character GSTIN (e.g. 29AABCN1234F1Z5).")
        private String gstin;

        private BigDecimal totalFundingRaised;

        @Min(value = 0, message = "Experience years must be 0 or greater.")
        private Integer experienceYears;
    }
}
