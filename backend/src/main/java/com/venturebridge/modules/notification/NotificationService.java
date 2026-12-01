package com.venturebridge.modules.notification;

import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public Notification createNotification(User user, String title, String message, String type, String actionLink) {
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .notificationType(type != null ? type : "GENERAL")
                .actionLink(actionLink)
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build();

        notification = notificationRepository.save(notification);

        // Broadcast in real-time via STOMP WebSocket
        try {
            messagingTemplate.convertAndSend("/topic/notifications/" + user.getId(), notification);
        } catch (Exception ex) {
            log.warn("Could not deliver real-time WebSocket notification to user {}: {}", user.getId(), ex.getMessage());
        }

        return notification;
    }

    @Transactional
    public Notification createNotification(Long userId, String title, String message, String type, String actionLink) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        return createNotification(user, title, message, type, actionLink);
    }

    @Transactional
    public void notifyAdmins(String title, String message, String type, String actionLink) {
        List<User> admins = userRepository.findByPrimaryRole("ROLE_ADMIN");
        for (User admin : admins) {
            createNotification(admin, title, message, type, actionLink);
        }
    }

    @Transactional(readOnly = true)
    public List<Notification> getUserNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public void markAsRead(Long userId, Long notificationId) {
        Notification notif = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "id", notificationId));
        if (notif.getUser().getId().equals(userId)) {
            notif.setIsRead(true);
            notificationRepository.save(notif);
        }
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> notifs = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        for (Notification n : notifs) {
            n.setIsRead(true);
        }
        notificationRepository.saveAll(notifs);
    }

    @Transactional
    public void deleteNotification(Long userId, Long notificationId) {
        Notification notif = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "id", notificationId));
        if (notif.getUser().getId().equals(userId)) {
            notificationRepository.delete(notif);
        }
    }
}
