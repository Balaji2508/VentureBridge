package com.venturebridge.modules.messaging;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/messages")
@RequiredArgsConstructor
@Tag(name = "Messaging", description = "Real-time Chat and Messaging")
public class MessageController {

    private final MessageService messageService;

    @GetMapping("/conversations")
    @Operation(summary = "Get all active conversation threads")
    public ResponseEntity<ApiResponse<List<MessageDto.ConversationSummary>>> getConversations(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(messageService.getConversationsList(principal.getId())));
    }

    @GetMapping("/conversations/{partnerId}")
    @Operation(summary = "Get full message history with a specific user")
    public ResponseEntity<ApiResponse<List<MessageDto.Response>>> getConversation(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long partnerId) {
        return ResponseEntity.ok(ApiResponse.ok(messageService.getConversation(principal.getId(), partnerId)));
    }

    @PutMapping("/conversations/{partnerId}/read")
    @Operation(summary = "Mark all unread messages from a partner as read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long partnerId) {
        messageService.markConversationAsRead(principal.getId(), partnerId);
        return ResponseEntity.ok(ApiResponse.ok("Conversation marked as read", null));
    }

    @PostMapping("/send")
    @Operation(summary = "Send a direct message")
    public ResponseEntity<ApiResponse<MessageDto.Response>> sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody MessageDto.SendRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Message sent", messageService.sendMessage(principal.getId(), request)));
    }
}
