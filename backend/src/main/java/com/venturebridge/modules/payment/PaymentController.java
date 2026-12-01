package com.venturebridge.modules.payment;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Tag(name = "Payments", description = "Payment Processing & Razorpay Gateway")
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentTransactionRepository paymentRepository;

    @PostMapping({"/create-order", "/razorpay/create-order"})
    @Operation(summary = "Create a Razorpay payment order in INR (amount in paise) for plan upgrade")
    public ResponseEntity<ApiResponse<PaymentDto.OrderResponse>> createOrder(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody PaymentDto.OrderRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(paymentService.createOrder(principal.getId(), request)));
    }

    @PostMapping({"/verify", "/razorpay/verify"})
    @Operation(summary = "Verify Razorpay gateway signature and activate founder subscription")
    public ResponseEntity<ApiResponse<PaymentTransaction>> verifyPayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody PaymentDto.VerifyRequest request) {
        PaymentTransaction tx = paymentService.verifyAndActivate(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Payment verified and subscription activated", tx));
    }

    @PostMapping("/fail")
    @Operation(summary = "Mark a failed Razorpay checkout attempt without activating subscription")
    public ResponseEntity<ApiResponse<PaymentTransaction>> markFailed(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam String orderId) {
        return ResponseEntity.ok(ApiResponse.ok("Payment marked as failed", paymentService.markPaymentFailed(principal.getId(), orderId)));
    }

    @PostMapping("/webhook")
    @Operation(summary = "Handle Razorpay server-to-server webhook events with HMAC signature validation")
    public ResponseEntity<ApiResponse<String>> handleWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        String result = paymentService.handleWebhook(rawPayload, signature);
        return ResponseEntity.ok(ApiResponse.ok(result, result));
    }

    @GetMapping("/receipt/{id}")
    @Operation(summary = "Get formal GST-compliant payment receipt & tax invoice in INR")
    public ResponseEntity<ApiResponse<PaymentDto.ReceiptResponse>> getReceipt(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(paymentService.getReceipt(principal.getId(), id)));
    }

    @GetMapping({"/history", "/my-history"})
    @Operation(summary = "Get finalized user payment transaction history (SUCCESS and FAILED only)")
    public ResponseEntity<ApiResponse<List<PaymentTransaction>>> getMyHistory(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long startupId) {
        List<PaymentTransaction> list = (startupId != null
                ? paymentRepository.findByUserIdAndStartupIdOrderByIdDesc(principal.getId(), startupId)
                : paymentRepository.findByUserIdOrderByIdDesc(principal.getId()))
                .stream()
                .filter(tx -> "SUCCESS".equalsIgnoreCase(tx.getStatus())
                        || "PAID".equalsIgnoreCase(tx.getStatus())
                        || "FAILED".equalsIgnoreCase(tx.getStatus()))
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(list));
    }
}
