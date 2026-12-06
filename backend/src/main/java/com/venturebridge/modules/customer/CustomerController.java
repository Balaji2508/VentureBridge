package com.venturebridge.modules.customer;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.Notification;
import com.venturebridge.modules.notification.NotificationRepository;
import com.venturebridge.modules.product.Product;
import com.venturebridge.modules.product.ProductRepository;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Customer Portal", description = "Customer Profile & Product Inquiries")
public class CustomerController {

    private final CustomerProfileRepository customerProfileRepository;
    private final EnquiryRepository enquiryRepository;
    private final ProductRepository productRepository;
    private final StartupRepository startupRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final ProcurementQueryService procurementQueryService;

    @PostMapping("/api/v1/customer/procurement-queries")
    @Operation(summary = "Submit a new procurement query to Admin desk")
    public ResponseEntity<ApiResponse<ProcurementQueryDto.CustomerResponse>> submitProcurementQuery(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProcurementQueryDto.SubmitRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Procurement query submitted successfully",
                procurementQueryService.submitQuery(principal.getId(), request)));
    }

    @GetMapping("/api/v1/customer/procurement-queries")
    @Operation(summary = "Get all procurement queries submitted by this customer")
    public ResponseEntity<ApiResponse<List<ProcurementQueryDto.CustomerResponse>>> getMyProcurementQueries(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(procurementQueryService.getMyQueries(principal.getId())));
    }

    @GetMapping("/api/v1/customer/procurement-queries/{id}")
    @Operation(summary = "Get single procurement query details for customer")
    public ResponseEntity<ApiResponse<ProcurementQueryDto.CustomerResponse>> getCustomerQueryDetail(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(procurementQueryService.getCustomerQueryDetail(principal.getId(), id)));
    }

    @GetMapping("/api/v1/customer/profile")
    @Operation(summary = "Get current customer profile")
    public ResponseEntity<ApiResponse<CustomerProfile>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        CustomerProfile profile = customerProfileRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("CustomerProfile", "userId", principal.getId()));
        return ResponseEntity.ok(ApiResponse.ok(profile));
    }

    @PutMapping("/api/v1/customer/profile")
    @Operation(summary = "Update current customer / enterprise partner profile")
    public ResponseEntity<ApiResponse<CustomerProfile>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProfileUpdateRequest request) {
        CustomerProfile profile = customerProfileRepository.findByUserId(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("CustomerProfile", "userId", principal.getId()));

        if (request.getCompanyName() != null) profile.setCompanyName(request.getCompanyName());
        if (request.getJobTitle() != null) profile.setJobTitle(request.getJobTitle());
        if (request.getCompanySize() != null) profile.setCompanySize(request.getCompanySize());
        if (request.getState() != null) profile.setState(request.getState());
        if (request.getCity() != null) profile.setCity(request.getCity());
        if (request.getPincode() != null) profile.setPincode(request.getPincode());
        if (request.getGstin() != null) profile.setGstin(request.getGstin());
        if (request.getIndustry() != null) profile.setIndustry(request.getIndustry());
        if (request.getProcurementInterests() != null) profile.setProcurementInterests(request.getProcurementInterests());
        if (request.getBio() != null) profile.setBio(request.getBio());

        profile = customerProfileRepository.save(profile);
        return ResponseEntity.ok(ApiResponse.ok("Customer profile updated", profile));
    }

    @PostMapping("/api/v1/customer/enquiries")
    @Operation(summary = "Send product inquiry or enterprise demo request")
    public ResponseEntity<ApiResponse<Enquiry>> sendEnquiry(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SendEnquiryRequest request) {
        User sender = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", principal.getId()));

        Product product = null;
        if (request.getProductId() != null) {
            product = productRepository.findById(request.getProductId()).orElse(null);
        }

        Startup startup = null;
        if (request.getStartupId() != null) {
            startup = startupRepository.findById(request.getStartupId())
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", request.getStartupId()));
        } else if (product != null) {
            startup = product.getStartup();
        } else {
            throw new com.venturebridge.common.BadRequestException("Startup ID or Product ID is required.");
        }

        if (!"ACTIVE".equalsIgnoreCase(startup.getStatus())) {
            throw new com.venturebridge.common.BadRequestException("This startup is currently inactive and not accepting new enquiries.");
        }

        Enquiry enquiry = Enquiry.builder()
                .sender(sender)
                .startup(startup)
                .product(product)
                .subject(request.getSubject() != null && !request.getSubject().isBlank()
                        ? request.getSubject().trim()
                        : (product != null ? "Product Enquiry: " + product.getName() : "Vendor Enquiry: " + startup.getName()))
                .message(request.getMessage().trim())
                .contactEmail(request.getContactEmail() != null ? request.getContactEmail() : sender.getEmail())
                .phone(request.getPhone() != null ? request.getPhone() : sender.getPhone())
                .status("NEW")
                .build();

        enquiry = enquiryRepository.save(enquiry);

        // Notify founder
        Notification notif = Notification.builder()
                .user(startup.getFounder())
                .title("New Customer Enquiry for " + startup.getName())
                .message(sender.getFullName() + " sent an enterprise inquiry: " + (request.getMessage().length() > 50 ? request.getMessage().substring(0, 47) + "..." : request.getMessage()))
                .notificationType("ENQUIRY")
                .actionLink("/founder/products")
                .isRead(false)
                .build();
        notificationRepository.save(notif);

        return ResponseEntity.ok(ApiResponse.ok("Enquiry submitted successfully", enquiry));
    }

    @GetMapping("/api/v1/customer/enquiries")
    @Operation(summary = "Get list of enquiries sent by this customer")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<Enquiry>>> getSentEnquiries(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(enquiryRepository.findBySenderIdOrderByCreatedAtDesc(principal.getId())));
    }

    @GetMapping("/api/v1/customer/enquiries/{id}")
    @Operation(summary = "Get single enquiry details belonging to this customer")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Enquiry>> getSentEnquiryDetail(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        Enquiry enquiry = enquiryRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry", "id", id));
        if (!enquiry.getSender().getId().equals(principal.getId())) {
            throw new org.springframework.security.access.AccessDeniedException("You do not have permission to view this enquiry.");
        }
        return ResponseEntity.ok(ApiResponse.ok(enquiry));
    }

    @GetMapping("/api/v1/founder/customer-enquiries")
    @Operation(summary = "Get list of customer enquiries received by founder")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<Enquiry>>> getReceivedEnquiries(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(enquiryRepository.findByStartupFounderIdOrderByCreatedAtDesc(principal.getId())));
    }

    @Data
    public static class ProfileUpdateRequest {
        private String companyName;
        private String jobTitle;
        private String companySize;
        private String state;
        private String city;
        @jakarta.validation.constraints.Pattern(regexp = "^$|^[1-9][0-9]{5}$", message = "PIN code must be a valid 6-digit Indian postal code.")
        private String pincode;

        @jakarta.validation.constraints.Pattern(regexp = "^$|^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$", message = "Enter a valid 15-character GSTIN (e.g. 29AABCN1234F1Z5).")
        private String gstin;
        private String industry;
        private String procurementInterests;
        private String bio;
    }

    @Data
    public static class SendEnquiryRequest {
        private Long startupId;

        private Long productId;

        private String subject;

        @NotBlank(message = "Message is required")
        private String message;

        private String contactEmail;
        private String phone;
    }
}
