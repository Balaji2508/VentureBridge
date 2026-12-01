package com.venturebridge.modules.startup;

import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class PitchDeckAuditService {

    private final PitchDeckAccessLogRepository auditLogRepository;
    private final StartupRepository startupRepository;
    private final UserRepository userRepository;

    @Transactional(propagation = Propagation.REQUIRED)
    public void recordEvent(Long startupId, Long documentId, Long actorUserId, String action, String outcome, String details) {
        saveLog(startupId, documentId, actorUserId, action, outcome, details);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordDeniedEvent(Long startupId, Long documentId, Long actorUserId, String action, String outcome, String details) {
        saveLog(startupId, documentId, actorUserId, action, outcome, details);
    }

    private void saveLog(Long startupId, Long documentId, Long actorUserId, String action, String outcome, String details) {
        if (startupId == null || actorUserId == null) return;
        Startup startup = startupRepository.findById(startupId).orElse(null);
        User actor = userRepository.findById(actorUserId).orElse(null);
        if (startup == null || actor == null) return;

        PitchDeckAccessLog logEntry = PitchDeckAccessLog.builder()
                .startup(startup)
                .documentId(documentId)
                .actor(actor)
                .actorRole(actor.getPrimaryRole() != null ? actor.getPrimaryRole() : "ROLE_USER")
                .action(action)
                .outcome(outcome)
                .details(details)
                .createdAt(LocalDateTime.now())
                .build();
        auditLogRepository.save(logEntry);
    }
}
