package com.venturebridge.modules.customer;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.Notification;
import com.venturebridge.modules.notification.NotificationRepository;
import com.venturebridge.modules.product.Product;
import com.venturebridge.modules.product.ProductRepository;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProcurementQueryService {

    private final ProcurementQueryRepository queryRepository;
    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final ProductRepository productRepository;
    private final NotificationRepository notificationRepository;
    private final com.venturebridge.modules.notification.NotificationService notificationService;

    @Transactional
    public ProcurementQueryDto.CustomerResponse submitQuery(Long customerId, ProcurementQueryDto.SubmitRequest request) {
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", customerId));

        Startup startup = null;
        if (request.getStartupId() != null) {
            startup = startupRepository.findById(request.getStartupId()).orElse(null);
        }

        Product product = null;
        if (request.getProductId() != null) {
            product = productRepository.findById(request.getProductId()).orElse(null);
            if (startup == null && product != null) {
                startup = product.getStartup();
            }
        }

        String refId = generateReferenceId();

        ProcurementQuery query = ProcurementQuery.builder()
                .referenceId(refId)
                .customer(customer)
                .startup(startup)
                .product(product)
                .subject(request.getSubject())
                .category(request.getCategory() != null ? request.getCategory() : "VENDOR_DILIGENCE")
                .description(request.getDescription())
                .quantity(request.getQuantity())
                .budgetInr(request.getBudgetInr())
                .timeline(request.getTimeline())
                .contactEmail(request.getContactEmail() != null && !request.getContactEmail().isBlank() ? request.getContactEmail() : customer.getEmail())
                .contactPhone(request.getContactPhone() != null && !request.getContactPhone().isBlank() ? request.getContactPhone() : customer.getPhone())
                .attachmentUrl(request.getAttachmentUrl())
                .status("SUBMITTED")
                .build();

        query = queryRepository.save(query);

        // Notify Admins via NotificationService
        try {
            notificationService.notifyAdmins(
                    "New Procurement Query: " + refId,
                    customer.getFullName() + " submitted a procurement query: " + request.getSubject(),
                    "SUPPORT",
                    "/admin/reports"
            );
        } catch (Exception e) {
            log.warn("Failed to notify admins of procurement query: {}", e.getMessage());
        }

        return mapToCustomerDto(query);
    }

    @Transactional(readOnly = true)
    public List<ProcurementQueryDto.CustomerResponse> getMyQueries(Long customerId) {
        return queryRepository.findByCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(this::mapToCustomerDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProcurementQueryDto.CustomerResponse getCustomerQueryDetail(Long customerId, Long queryId) {
        ProcurementQuery query = queryRepository.findById(queryId)
                .orElseThrow(() -> new ResourceNotFoundException("ProcurementQuery", "id", queryId));

        if (!query.getCustomer().getId().equals(customerId)) {
            throw new org.springframework.security.access.AccessDeniedException("You are not authorized to view this procurement query.");
        }

        return mapToCustomerDto(query);
    }

    @Transactional(readOnly = true)
    public List<ProcurementQueryDto.AdminResponse> getAllQueriesForAdmin(String status, String search) {
        List<ProcurementQuery> queries;
        if (search != null && !search.isBlank()) {
            queries = queryRepository.searchQueries("%" + search.trim().toLowerCase() + "%");
        } else if (status != null && !status.isBlank() && !status.equalsIgnoreCase("ALL")) {
            queries = queryRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase());
        } else {
            queries = queryRepository.findAllByOrderByCreatedAtDesc();
        }

        return queries.stream()
                .map(this::mapToAdminDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProcurementQueryDto.AdminResponse getAdminQueryDetail(Long queryId) {
        ProcurementQuery query = queryRepository.findById(queryId)
                .orElseThrow(() -> new ResourceNotFoundException("ProcurementQuery", "id", queryId));
        return mapToAdminDto(query);
    }

    @Transactional
    public ProcurementQueryDto.AdminResponse updateQueryStatus(Long adminId, Long queryId, ProcurementQueryDto.StatusUpdateRequest request) {
        ProcurementQuery query = queryRepository.findById(queryId)
                .orElseThrow(() -> new ResourceNotFoundException("ProcurementQuery", "id", queryId));

        User admin = userRepository.findById(adminId).orElse(null);
        if (admin != null) {
            query.setAssignedAdmin(admin);
        }

        String oldStatus = query.getStatus();
        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            query.setStatus(request.getStatus().toUpperCase());
        }

        if (request.getAdminNotes() != null) {
            query.setAdminNotes(request.getAdminNotes());
        }

        if (request.getAdminResponse() != null) {
            query.setAdminResponse(request.getAdminResponse());
        }

        query = queryRepository.save(query);

        // Notify Customer if status changed or response provided
        try {
            boolean hasResponse = request.getAdminResponse() != null && !request.getAdminResponse().isBlank();
            boolean statusChanged = !query.getStatus().equalsIgnoreCase(oldStatus);

            if (hasResponse || statusChanged) {
                String notifMsg = hasResponse
                        ? "Admin response received: " + (request.getAdminResponse().length() > 60 ? request.getAdminResponse().substring(0, 57) + "..." : request.getAdminResponse())
                        : "Status updated to " + query.getStatus();

                Notification notif = Notification.builder()
                        .user(query.getCustomer())
                        .title("Update on Procurement Query #" + query.getReferenceId())
                        .message(notifMsg)
                        .notificationType("SUPPORT")
                        .actionLink("/customer/support")
                        .isRead(false)
                        .build();
                notificationRepository.save(notif);
            }
        } catch (Exception e) {
            log.warn("Failed to notify customer of query update: {}", e.getMessage());
        }

        return mapToAdminDto(query);
    }

    private String generateReferenceId() {
        int year = Year.now().getValue();
        int randomNum = 10000 + new Random().nextInt(90000);
        return String.format("PRQ-%d-%d", year, randomNum);
    }

    public ProcurementQueryDto.CustomerResponse mapToCustomerDto(ProcurementQuery q) {
        return ProcurementQueryDto.CustomerResponse.builder()
                .id(q.getId())
                .referenceId(q.getReferenceId())
                .customerId(q.getCustomer().getId())
                .customerName(q.getCustomer().getFullName())
                .customerEmail(q.getCustomer().getEmail())
                .startupId(q.getStartup() != null ? q.getStartup().getId() : null)
                .startupName(q.getStartup() != null ? q.getStartup().getName() : null)
                .productId(q.getProduct() != null ? q.getProduct().getId() : null)
                .productName(q.getProduct() != null ? q.getProduct().getName() : null)
                .subject(q.getSubject())
                .category(q.getCategory())
                .description(q.getDescription())
                .quantity(q.getQuantity())
                .budgetInr(q.getBudgetInr())
                .timeline(q.getTimeline())
                .contactEmail(q.getContactEmail())
                .contactPhone(q.getContactPhone())
                .attachmentUrl(q.getAttachmentUrl())
                .status(q.getStatus())
                .adminResponse(q.getAdminResponse())
                .createdAt(q.getCreatedAt())
                .updatedAt(q.getUpdatedAt())
                .build();
    }

    public ProcurementQueryDto.AdminResponse mapToAdminDto(ProcurementQuery q) {
        return ProcurementQueryDto.AdminResponse.builder()
                .id(q.getId())
                .referenceId(q.getReferenceId())
                .customerId(q.getCustomer().getId())
                .customerName(q.getCustomer().getFullName())
                .customerEmail(q.getCustomer().getEmail())
                .customerPhone(q.getCustomer().getPhone())
                .startupId(q.getStartup() != null ? q.getStartup().getId() : null)
                .startupName(q.getStartup() != null ? q.getStartup().getName() : null)
                .productId(q.getProduct() != null ? q.getProduct().getId() : null)
                .productName(q.getProduct() != null ? q.getProduct().getName() : null)
                .subject(q.getSubject())
                .category(q.getCategory())
                .description(q.getDescription())
                .quantity(q.getQuantity())
                .budgetInr(q.getBudgetInr())
                .timeline(q.getTimeline())
                .contactEmail(q.getContactEmail())
                .contactPhone(q.getContactPhone())
                .attachmentUrl(q.getAttachmentUrl())
                .status(q.getStatus())
                .adminNotes(q.getAdminNotes())
                .adminResponse(q.getAdminResponse())
                .assignedAdminId(q.getAssignedAdmin() != null ? q.getAssignedAdmin().getId() : null)
                .assignedAdminName(q.getAssignedAdmin() != null ? q.getAssignedAdmin().getFullName() : null)
                .createdAt(q.getCreatedAt())
                .updatedAt(q.getUpdatedAt())
                .build();
    }
}
