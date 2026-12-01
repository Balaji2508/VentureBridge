package com.venturebridge.modules.messaging;

import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.Notification;
import com.venturebridge.modules.notification.NotificationRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final com.venturebridge.modules.startup.StartupRepository startupRepository;
    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public MessageDto.Response sendMessage(Long senderId, MessageDto.SendRequest request) {
        if (senderId.equals(request.getRecipientId())) {
            throw new com.venturebridge.common.BadRequestException("You cannot send messages to yourself.");
        }

        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", senderId));
        User recipient = userRepository.findById(request.getRecipientId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getRecipientId()));

        Message message = Message.builder()
                .sender(sender)
                .recipient(recipient)
                .content(request.getContent())
                .messageType(request.getMessageType() != null ? request.getMessageType() : "TEXT")
                .isRead(false)
                .build();

        message = messageRepository.save(message);
        MessageDto.Response response = mapToDto(message);

        // Real-time WebSocket delivery
        try {
            messagingTemplate.convertAndSend("/topic/messages/" + recipient.getId(), response);
        } catch (Exception ignored) {
        }

        // Notification for recipient with role-specific link
        String targetLink = "/messages";
        if (recipient.getPrimaryRole() != null) {
            String roleUpper = recipient.getPrimaryRole().toUpperCase();
            if (roleUpper.contains("CUSTOMER")) targetLink = "/customer/messages";
            else if (roleUpper.contains("FOUNDER")) targetLink = "/founder/appointments?tab=messages";
            else if (roleUpper.contains("INVESTOR")) targetLink = "/investor/appointments?tab=messages";
        }

        Notification notif = Notification.builder()
                .user(recipient)
                .title("New Message from " + sender.getFullName())
                .message(request.getContent().length() > 60 ? request.getContent().substring(0, 57) + "..." : request.getContent())
                .notificationType("MESSAGE")
                .actionLink(targetLink)
                .isRead(false)
                .build();
        notificationRepository.save(notif);

        return response;
    }

    @Transactional
    public List<MessageDto.Response> getConversation(Long userId, Long partnerId) {
        // Automatically mark unread messages from this partner as read
        messageRepository.markConversationAsRead(userId, partnerId);

        return messageRepository.findConversation(userId, partnerId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public void markConversationAsRead(Long userId, Long partnerId) {
        messageRepository.markConversationAsRead(userId, partnerId);
    }

    @Transactional(readOnly = true)
    public List<MessageDto.ConversationSummary> getConversationsList(Long userId) {
        List<Long> partnerIds = messageRepository.findDistinctConversationPartners(userId);
        List<MessageDto.ConversationSummary> summaries = new ArrayList<>();

        for (Long partnerId : partnerIds) {
            userRepository.findById(partnerId).ifPresent(partner -> {
                List<Message> conv = messageRepository.findConversation(userId, partnerId);
                if (!conv.isEmpty()) {
                    Message lastMsg = conv.get(conv.size() - 1);
                    long unread = conv.stream()
                            .filter(m -> m.getRecipient().getId().equals(userId) && !m.getIsRead())
                            .count();

                    String startupName = null;
                    String logoUrl = null;
                    List<com.venturebridge.modules.startup.Startup> startups = startupRepository.findByFounderId(partnerId);
                    if (!startups.isEmpty()) {
                        com.venturebridge.modules.startup.Startup s = startups.get(0);
                        startupName = s.getName();
                        logoUrl = s.getLogoUrl();
                    }

                    summaries.add(MessageDto.ConversationSummary.builder()
                            .partnerId(partner.getId())
                            .partnerName(partner.getFullName())
                            .partnerEmail(partner.getEmail())
                            .partnerRole(partner.getPrimaryRole())
                            .partnerStartupName(startupName)
                            .partnerLogoUrl(logoUrl)
                            .lastMessage(lastMsg.getContent())
                            .lastMessageTime(lastMsg.getCreatedAt())
                            .unreadCount(unread)
                            .build());
                }
            });
        }
        return summaries;
    }

    public MessageDto.Response mapToDto(Message m) {
        return MessageDto.Response.builder()
                .id(m.getId())
                .senderId(m.getSender().getId())
                .senderName(m.getSender().getFullName())
                .recipientId(m.getRecipient().getId())
                .recipientName(m.getRecipient().getFullName())
                .content(m.getContent())
                .isRead(m.getIsRead())
                .messageType(m.getMessageType())
                .createdAt(m.getCreatedAt())
                .build();
    }
}
